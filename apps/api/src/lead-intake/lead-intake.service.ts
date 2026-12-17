import { BadRequestException, Inject, Injectable } from "@nestjs/common";
import {
  ActivityType,
  AnalyticsEventType,
  ContactType,
  Prisma,
  TaskPriority
} from "@prisma/client";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { parseCsv } from "../business/csv";
import { normalizeContactValue } from "../business/duplicates";
import { calculateLeadScore } from "../business/lead-scoring";
import { AuthenticatedUser } from "../common/guards/authenticated-user.type";
import { PrismaService } from "../prisma/prisma.service";
import { normalizeStreetLine, normalizeZip } from "../providers/maps/address-utils";
import { MapsProvider, NormalizedAddress } from "../providers/maps/maps-provider.interface";
import { MAPS_PROVIDER } from "../providers/provider-tokens";
import { CreateManualLeadDto, ManualContactDto, ManualPropertyDto } from "./dto/create-manual-lead.dto";

@Injectable()
export class LeadIntakeService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(MAPS_PROVIDER) private readonly mapsProvider: MapsProvider
  ) {}

  async createManual(dto: CreateManualLeadDto, user: AuthenticatedUser) {
    const normalizedProperty = await this.mapsProvider.normalizeAddress(dto.property);

    return this.prisma.$transaction(async (tx) => {
      const property = await this.createOrReuseProperty(
        tx,
        dto.property,
        normalizedProperty,
        user.organizationId
      );
      const owner = await this.createOrReuseOwner(tx, dto.owner, user.organizationId);

      const contacts = [];
      for (const contact of dto.contacts ?? []) {
        contacts.push(await this.createOrReuseContact(tx, owner.id, contact));
      }

      const existingLead = await tx.lead.findUnique({
        where: {
          organizationId_propertyId_ownerId: {
            organizationId: user.organizationId,
            propertyId: property.id,
            ownerId: owner.id
          }
        },
        include: this.fullLeadInclude()
      });

      if (existingLead) {
        await tx.leadActivity.create({
          data: {
            leadId: existingLead.id,
            userId: user.id,
            type: ActivityType.NOTE,
            title: "Duplicate manual intake reviewed",
            description: "Manual intake matched an existing property and owner."
          }
        });

        return { duplicate: true, lead: existingLead };
      }

      const score = this.calculateInitialScore(dto, contacts.length);
      const assignedUserId = dto.assignedUserId || user.id;

      const lead = await tx.lead.create({
        data: {
          organizationId: user.organizationId,
          propertyId: property.id,
          ownerId: owner.id,
          assignedUserId,
          source: dto.source ?? "manual",
          priority: dto.priority ?? TaskPriority.MEDIUM,
          qualification: score.classification,
          estimatedValue: dto.estimatedValue ?? dto.property.estimatedValue,
          notes: dto.notes,
          scores: {
            create: score
          },
          activities: {
            create: {
              userId: user.id,
              type: ActivityType.NOTE,
              title: "Manual lead created",
              description: "Property, owner, contacts, and initial score were created."
            }
          },
          analyticsEvents: {
            create: {
              organizationId: user.organizationId,
              userId: user.id,
              eventType: AnalyticsEventType.LEAD_CREATED,
              source: dto.source ?? "manual",
              metadata: { classification: score.classification, totalScore: score.totalScore }
            }
          }
        },
        include: this.fullLeadInclude()
      });

      await tx.auditLog.create({
        data: {
          organizationId: user.organizationId,
          userId: user.id,
          entityType: "Lead",
          entityId: lead.id,
          action: "manual_create",
          after: {
            propertyId: property.id,
            ownerId: owner.id,
            contactCount: contacts.length,
            totalScore: score.totalScore
          }
        }
      });

      await tx.sellerProfile.create({
        data: {
          organizationId: user.organizationId,
          ownerId: owner.id,
          leadId: lead.id,
          source: dto.source ?? "manual",
          conditionNotes: dto.notes,
          createdById: user.id,
          updatedById: user.id
        }
      });

      await tx.activityTimeline.create({
        data: {
          organizationId: user.organizationId,
          leadId: lead.id,
          propertyId: property.id,
          ownerId: owner.id,
          userId: user.id,
          type: "lead.created",
          title: "Lead created",
          description: "Property, owner, contacts, and initial score were created.",
          metadata: {
            source: dto.source ?? "manual",
            classification: score.classification,
            totalScore: score.totalScore
          },
          createdById: user.id,
          updatedById: user.id
        }
      });

      return { duplicate: false, lead };
    });
  }

  async importCsv(
    file: { buffer: Buffer; originalname: string; mimetype: string; size: number } | undefined,
    user: AuthenticatedUser
  ) {
    if (!file?.buffer?.length) {
      throw new BadRequestException("CSV file is required.");
    }

    const importId = randomUUID();
    const storageKey = `organizations/${user.organizationId}/imports/${importId}/${file.originalname}`;
    await this.persistUploadedFile(storageKey, file.buffer);
    const parsed = parseCsv(file.buffer.toString("utf-8"));
    const errors: Array<{ row: number; message: string }> = [];
    const createdLeadIds: string[] = [];
    const duplicateLeadIds: string[] = [];
    let skippedRows = 0;

    const upload = await this.prisma.file.create({
      data: {
        organizationId: user.organizationId,
        uploadedById: user.id,
        fileName: file.originalname,
        fileType: file.mimetype || "text/csv",
        storageKey
      }
    });

    for (const [index, row] of parsed.rows.entries()) {
      const rowNumber = index + 2;
      const mapped = this.mapCsvRow(row);
      const validationError = this.validateManualLead(mapped);
      if (validationError) {
        skippedRows += 1;
        errors.push({ row: rowNumber, message: validationError });
        continue;
      }

      const result = await this.createManual(
        {
          ...mapped,
          source: mapped.source ?? "csv_import"
        },
        user
      );

      if (result.duplicate) {
        duplicateLeadIds.push(result.lead.id);
      } else {
        createdLeadIds.push(result.lead.id);
      }
    }

    await this.prisma.$transaction([
      this.prisma.analyticsEvent.create({
        data: {
          organizationId: user.organizationId,
          userId: user.id,
          eventType: AnalyticsEventType.LEAD_IMPORTED,
          source: "csv",
          metadata: {
            importId,
            fileId: upload.id,
            totalRows: parsed.rows.length,
            createdLeads: createdLeadIds.length,
            duplicateRows: duplicateLeadIds.length,
            skippedRows,
            errorCount: errors.length
          }
        }
      }),
      this.prisma.auditLog.create({
        data: {
          organizationId: user.organizationId,
          userId: user.id,
          entityType: "File",
          entityId: upload.id,
          action: "csv_import",
          after: {
            importId,
            storageKey,
            totalRows: parsed.rows.length,
            createdLeads: createdLeadIds.length,
            duplicateRows: duplicateLeadIds.length,
            skippedRows
          }
        }
      })
    ]);

    return {
      importId,
      fileId: upload.id,
      fileName: upload.fileName,
      totalRows: parsed.rows.length,
      createdLeads: createdLeadIds.length,
      duplicateRows: duplicateLeadIds.length,
      skippedRows,
      errors
    };
  }

  private async createOrReuseProperty(
    tx: Prisma.TransactionClient,
    property: ManualPropertyDto,
    normalized: NormalizedAddress,
    organizationId: string
  ) {
    const parcelNumber = property.parcelNumber?.trim();
    if (parcelNumber) {
      const existing = await tx.property.findFirst({ where: { organizationId, parcelNumber } });
      if (existing) return existing;
    }

    const candidateProperties = await tx.property.findMany({
      where: {
        organizationId,
        OR: [
          { normalizedAddressLine1: normalized.addressLine1, normalizedZip: normalized.zip },
          { normalizedZip: normalized.zip },
          { zip: property.zip.trim() }
        ]
      }
    });
    const existingByAddress = candidateProperties.find((candidate) => {
      const candidateLine = candidate.normalizedAddressLine1 ?? normalizeStreetLine(candidate.addressLine1);
      const candidateZip = candidate.normalizedZip ?? normalizeZip(candidate.zip);
      return candidateLine === normalized.addressLine1 && candidateZip === normalized.zip;
    });
    if (existingByAddress) return existingByAddress;

    return tx.property.create({
      data: {
        organizationId,
        addressLine1: normalized.displayAddressLine1,
        addressLine2: property.addressLine2?.trim(),
        city: normalized.city,
        state: normalized.state,
        zip: normalized.zip,
        formattedAddress: normalized.formattedAddress,
        normalizedAddressLine1: normalized.addressLine1,
        normalizedCity: normalized.city.toUpperCase(),
        normalizedState: normalized.state,
        normalizedZip: normalized.zip,
        googlePlaceId: normalized.placeId,
        geocodedAt: new Date(),
        county: property.county?.trim(),
        parcelNumber,
        latitude: normalized.latitude ?? property.latitude,
        longitude: normalized.longitude ?? property.longitude,
        propertyType: property.propertyType,
        beds: property.beds,
        baths: property.baths,
        squareFeet: property.squareFeet,
        lotSize: property.lotSize,
        yearBuilt: property.yearBuilt,
        estimatedValue: property.estimatedValue,
        lastSalePrice: property.lastSalePrice
      }
    });
  }

  private async createOrReuseOwner(
    tx: Prisma.TransactionClient,
    owner: CreateManualLeadDto["owner"],
    organizationId: string
  ) {
    const existing = await tx.owner.findFirst({
      where: {
        organizationId,
        fullName: { equals: owner.fullName.trim(), mode: "insensitive" },
        mailingZip: owner.mailingZip?.trim()
      }
    });

    if (existing) return existing;

    return tx.owner.create({
      data: {
        organizationId,
        fullName: owner.fullName.trim(),
        mailingAddress: owner.mailingAddress?.trim(),
        mailingCity: owner.mailingCity?.trim(),
        mailingState: owner.mailingState?.trim().toUpperCase(),
        mailingZip: owner.mailingZip?.trim(),
        isAbsenteeOwner: owner.isAbsenteeOwner ?? false,
        ownershipLengthYears: owner.ownershipLengthYears
      }
    });
  }

  private createOrReuseContact(
    tx: Prisma.TransactionClient,
    ownerId: string,
    contact: ManualContactDto
  ) {
    const normalized = normalizeContactValue(contact.type, contact.value);
    return tx.contact.upsert({
      where: {
        ownerId_type_value: {
          ownerId,
          type: contact.type,
          value: normalized
        }
      },
      create: {
        ownerId,
        type: contact.type,
        value: normalized,
        label: contact.label,
        confidenceScore: contact.confidenceScore,
        isPrimary: contact.isPrimary ?? false,
        isDoNotCall: contact.isDoNotCall ?? false,
        source: contact.source ?? "manual"
      },
      update: {
        label: contact.label,
        confidenceScore: contact.confidenceScore,
        isPrimary: contact.isPrimary ?? false,
        isDoNotCall: contact.isDoNotCall ?? false,
        source: contact.source ?? "manual"
      }
    });
  }

  private calculateInitialScore(dto: CreateManualLeadDto, contactCount: number) {
    return calculateLeadScore({
      isAbsenteeOwner: dto.owner.isAbsenteeOwner ?? false,
      hasEstimatedValue: Boolean(dto.property.estimatedValue),
      notes: dto.notes,
      contactCount
    });
  }

  private fullLeadInclude() {
    return {
      property: true,
      owner: { include: { contacts: true } },
      assignedUser: true,
      scores: { orderBy: { createdAt: "desc" as const }, take: 1 },
      activities: { orderBy: { createdAt: "desc" as const }, take: 10 },
      followUpTasks: { orderBy: { dueDate: "asc" as const }, take: 10 },
      maoCalculations: { orderBy: { createdAt: "desc" as const }, take: 3 },
      comparableProperties: { orderBy: { createdAt: "desc" as const }, take: 5 },
      calls: { orderBy: { createdAt: "desc" as const }, take: 5 },
      contractDrafts: { orderBy: { createdAt: "desc" as const }, take: 5 }
    };
  }

  private mapCsvRow(row: Record<string, string>): CreateManualLeadDto {
    const read = (...keys: string[]) => {
      const found = keys.find((key) => row[key] || row[key.toLowerCase()] || row[key.toUpperCase()]);
      if (!found) return "";
      return row[found] || row[found.toLowerCase()] || row[found.toUpperCase()] || "";
    };

    const contacts: ManualContactDto[] = [];
    const phone = read("phone", "ownerPhone", "owner_phone", "Phone");
    const email = read("email", "ownerEmail", "owner_email", "Email");
    if (phone) {
      contacts.push({ type: ContactType.PHONE, value: phone, label: "CSV phone", isPrimary: true, source: "csv_import" });
    }
    if (email) {
      contacts.push({ type: ContactType.EMAIL, value: email, label: "CSV email", source: "csv_import" });
    }

    return {
      property: {
        addressLine1: read("addressLine1", "address", "propertyAddress", "property_address"),
        city: read("city"),
        state: read("state"),
        zip: read("zip", "zipcode", "postalCode"),
        county: read("county") || undefined,
        parcelNumber: read("parcelNumber", "parcel", "parcel_number") || undefined,
        beds: this.optionalNumber(read("beds")),
        baths: this.optionalNumber(read("baths")),
        squareFeet: this.optionalNumber(read("squareFeet", "sqft", "square_feet")),
        yearBuilt: this.optionalNumber(read("yearBuilt", "year_built")),
        estimatedValue: this.optionalNumber(read("estimatedValue", "value", "estimated_value")),
        lastSalePrice: this.optionalNumber(read("lastSalePrice", "last_sale_price"))
      },
      owner: {
        fullName: read("ownerName", "owner", "fullName", "owner_name"),
        mailingAddress: read("mailingAddress", "mailing_address") || undefined,
        mailingCity: read("mailingCity", "mailing_city") || undefined,
        mailingState: read("mailingState", "mailing_state") || undefined,
        mailingZip: read("mailingZip", "mailing_zip") || undefined,
        isAbsenteeOwner: ["true", "yes", "1"].includes(read("isAbsenteeOwner", "absentee", "absentee_owner").toLowerCase())
      },
      contacts,
      source: read("source") || "csv_import",
      priority: this.priorityFromCsv(read("priority")),
      estimatedValue: this.optionalNumber(read("estimatedValue", "value", "estimated_value")),
      notes: read("notes") || undefined
    };
  }

  private validateManualLead(dto: CreateManualLeadDto) {
    if (!dto.owner.fullName) return "ownerName is required.";
    if (!dto.property.addressLine1) return "addressLine1 or address is required.";
    if (!dto.property.city) return "city is required.";
    if (!dto.property.state) return "state is required.";
    if (!dto.property.zip) return "zip is required.";
    return null;
  }

  private optionalNumber(value: string) {
    if (!value) return undefined;
    const parsed = Number(value.replace(/[$,]/g, ""));
    return Number.isFinite(parsed) ? parsed : undefined;
  }

  private priorityFromCsv(value: string) {
    const upper = value.toUpperCase();
    if (["LOW", "MEDIUM", "HIGH", "URGENT"].includes(upper)) return upper as TaskPriority;
    return TaskPriority.MEDIUM;
  }

  private async persistUploadedFile(storageKey: string, buffer: Buffer) {
    const uploadRoot = process.env.LOCAL_UPLOAD_DIR ?? "storage";
    const target = join(process.cwd(), uploadRoot, storageKey);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, buffer);
  }
}
