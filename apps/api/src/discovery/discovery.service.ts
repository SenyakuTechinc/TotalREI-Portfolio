import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { ActivityType, AnalyticsEventType, Prisma, UserRole } from "@prisma/client";
import { createHash } from "node:crypto";
import { Permission, roleHasPermission } from "../business/permissions";
import { AuthenticatedUser } from "../common/guards/authenticated-user.type";
import { PrismaService } from "../prisma/prisma.service";
import { DiscoveryBulkDto, DiscoverySearchDto, SaveDiscoverySearchDto } from "./dto/discovery.dto";

type DiscoveryCard = {
  propertyId: string;
  leadId?: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  coordinates: { latitude: number; longitude: number } | null;
  badges: string[];
  financials: {
    estimatedValue: number | null;
    mortgageBalance: number | null;
    equity: number | null;
    lastSalePrice: number | null;
    lastSaleDate: Date | null;
  };
  property: {
    beds: number | null;
    baths: number | string | null;
    squareFeet: number | null;
    lotSize: number | null;
    yearBuilt: number | null;
    propertyType: string | null;
  };
  owner: {
    id?: string;
    name?: string;
    isAbsenteeOwner?: boolean;
  };
  lead: {
    status?: string;
    qualification?: string;
    assignedUserName?: string | null;
  };
  provider: {
    source: string;
    cached: boolean;
  };
};

@Injectable()
export class DiscoveryService {
  constructor(private readonly prisma: PrismaService) {}

  async search(dto: DiscoverySearchDto, user: AuthenticatedUser) {
    const page = dto.page ?? 1;
    const limit = dto.limit ?? 25;
    const request = {
      location: dto.location?.trim(),
      viewport: dto.viewport,
      polygon: dto.polygon,
      filters: dto.filters ?? {},
      sort: dto.sort ?? "updated_desc",
      page,
      limit
    };
    const cacheKey = this.cacheKey(user.organizationId, request);

    const properties = await this.prisma.property.findMany({
      where: this.buildPropertyWhere(dto, user),
      orderBy: this.orderBy(dto.sort),
      take: 500,
      include: {
        leads: {
          orderBy: { updatedAt: "desc" },
          take: 3,
          include: {
            owner: true,
            assignedUser: true,
            scores: { orderBy: { createdAt: "desc" }, take: 1 }
          }
        },
        mortgages: { where: { deletedAt: null, isOpen: true }, orderBy: { createdAt: "desc" }, take: 3 },
        liens: { where: { deletedAt: null, isOpen: true }, orderBy: { createdAt: "desc" }, take: 3 },
        taxRecords: { where: { deletedAt: null }, orderBy: { taxYear: "desc" }, take: 1 },
        valuationSnapshots: { where: { deletedAt: null }, orderBy: { effectiveAt: "desc" }, take: 1 },
        discoverySnapshots: { where: { deletedAt: null }, orderBy: { createdAt: "desc" }, take: 1 }
      }
    });

    const filtered = properties.map((property) => this.toCard(property)).filter((card) => this.matchesFilters(card, dto.filters));
    const sorted = this.sortCards(filtered, dto.sort);
    const paged = sorted.slice((page - 1) * limit, page * limit);
    const response = {
      data: paged,
      pagination: {
        page,
        limit,
        total: sorted.length,
        totalPages: Math.max(1, Math.ceil(sorted.length / limit))
      },
      facets: this.facets(sorted),
      clusters: this.clusters(sorted),
      provider: {
        name: "internal_property_cache",
        cacheKey,
        cached: false
      }
    };

    await this.prisma.searchResultCache.upsert({
      where: {
        organizationId_cacheKey: {
          organizationId: user.organizationId,
          cacheKey
        }
      },
      create: {
        organizationId: user.organizationId,
        cacheKey,
        request: this.snapshot(request),
        response: this.snapshot(response),
        resultCount: sorted.length,
        provider: "internal_property_cache",
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
        createdById: user.id,
        updatedById: user.id
      },
      update: {
        request: this.snapshot(request),
        response: this.snapshot(response),
        resultCount: sorted.length,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
        updatedById: user.id
      }
    });

    return response;
  }

  async save(dto: SaveDiscoverySearchDto, user: AuthenticatedUser) {
    const filters = dto.filters ?? {};
    const savedSearch = await this.prisma.savedSearch.create({
      data: {
        organizationId: user.organizationId,
        name: dto.name.trim(),
        description: dto.description,
        location: dto.location ? { query: dto.location } : undefined,
        viewport: this.optionalJson(dto.viewport),
        polygon: dto.polygon ? this.snapshot(dto.polygon) : undefined,
        filters: this.snapshot(filters),
        sort: dto.sort,
        isShared: dto.isShared ?? false,
        createdById: user.id,
        updatedById: user.id,
        filterRows: {
          create: Object.entries(filters).map(([filterKey, value]) => ({
            organizationId: user.organizationId,
            filterKey,
            value: this.snapshot(value),
            createdById: user.id,
            updatedById: user.id
          }))
        }
      },
      include: { filterRows: true }
    });

    await this.audit(user, "SavedSearch", savedSearch.id, "discovery_saved_search_created", {
      name: savedSearch.name
    });
    return savedSearch;
  }

  async saved(user: AuthenticatedUser) {
    return this.prisma.savedSearch.findMany({
      where: { organizationId: user.organizationId, deletedAt: null, scope: "discovery" },
      orderBy: { updatedAt: "desc" },
      include: { filterRows: true },
      take: 100
    });
  }

  async bulk(dto: DiscoveryBulkDto, user: AuthenticatedUser) {
    if (!dto.propertyIds.length) throw new BadRequestException("At least one property id is required.");
    const propertyIds = [...new Set(dto.propertyIds)];

    if (dto.action === "export") {
      this.assertPermission(user, Permission.DiscoveryExport);
      await this.assertPropertiesInOrg(propertyIds, user);
      await this.audit(user, "Property", "bulk", "discovery_exported", {
        propertyIds,
        count: propertyIds.length
      });
      return { action: dto.action, exported: propertyIds.length };
    }

    if (dto.action !== "convert") throw new BadRequestException("Unsupported discovery bulk action.");
    this.assertPermission(user, Permission.DiscoveryConvert);
    await this.assertPropertiesInOrg(propertyIds, user);
    const converted = [];
    for (const propertyId of propertyIds) {
      converted.push(await this.convert(propertyId, user));
    }
    return { action: dto.action, converted };
  }

  async convert(propertyId: string, user: AuthenticatedUser) {
    const property = await this.prisma.property.findFirst({
      where: { id: propertyId, organizationId: user.organizationId },
      include: { leads: { include: { owner: true }, orderBy: { updatedAt: "desc" }, take: 1 } }
    });
    if (!property) throw new NotFoundException("Property not found.");

    const existingLead = property.leads[0];
    if (existingLead) {
      await this.audit(user, "Lead", existingLead.id, "discovery_convert_duplicate", { propertyId });
      return { duplicate: true, lead: existingLead };
    }

    const lead = await this.prisma.$transaction(async (tx) => {
      const owner = await tx.owner.create({
        data: {
          organizationId: user.organizationId,
          fullName: "Unknown Owner",
          mailingAddress: property.addressLine1,
          mailingCity: property.city,
          mailingState: property.state,
          mailingZip: property.zip
        }
      });

      const created = await tx.lead.create({
        data: {
          organizationId: user.organizationId,
          propertyId: property.id,
          ownerId: owner.id,
          assignedUserId: user.role === UserRole.VIEWER ? undefined : user.id,
          source: "discovery",
          estimatedValue: property.estimatedValue,
          activities: {
            create: {
              userId: user.id,
              type: ActivityType.NOTE,
              title: "Lead converted from discovery",
              description: "Property discovery card was converted into a CRM lead."
            }
          },
          analyticsEvents: {
            create: {
              organizationId: user.organizationId,
              userId: user.id,
              eventType: AnalyticsEventType.LEAD_CREATED,
              source: "discovery",
              metadata: { propertyId: property.id }
            }
          }
        },
        include: { owner: true, property: true, assignedUser: true }
      });

      await tx.activityTimeline.create({
        data: {
          organizationId: user.organizationId,
          leadId: created.id,
          propertyId: property.id,
          ownerId: owner.id,
          userId: user.id,
          type: "lead.converted",
          title: "Discovery lead created",
          description: "Converted from the lead discovery workspace.",
          createdById: user.id,
          updatedById: user.id
        }
      });

      await tx.auditLog.create({
        data: {
          organizationId: user.organizationId,
          userId: user.id,
          entityType: "Lead",
          entityId: created.id,
          action: "discovery_convert",
          after: { propertyId: property.id, ownerId: owner.id }
        }
      });

      return created;
    });

    return { duplicate: false, lead };
  }

  private buildPropertyWhere(dto: DiscoverySearchDto, user: AuthenticatedUser): Prisma.PropertyWhereInput {
    const and: Prisma.PropertyWhereInput[] = [{ organizationId: user.organizationId }];
    const location = dto.location?.trim();
    if (location) {
      and.push({
        OR: [
          { addressLine1: { contains: location, mode: "insensitive" } },
          { city: { contains: location, mode: "insensitive" } },
          { county: { contains: location, mode: "insensitive" } },
          { zip: { contains: location } },
          { parcelNumber: { contains: location, mode: "insensitive" } },
          { leads: { some: { owner: { fullName: { contains: location, mode: "insensitive" } } } } }
        ]
      });
    }
    return { AND: and };
  }

  private orderBy(sort?: string): Prisma.PropertyOrderByWithRelationInput[] {
    if (sort === "value_desc") return [{ estimatedValue: "desc" }, { updatedAt: "desc" }];
    if (sort === "value_asc") return [{ estimatedValue: "asc" }, { updatedAt: "desc" }];
    if (sort === "created_desc") return [{ createdAt: "desc" }];
    return [{ updatedAt: "desc" }, { createdAt: "desc" }];
  }

  private sortCards(cards: DiscoveryCard[], sort?: string) {
    const copy = [...cards];
    if (sort === "equity_desc") {
      return copy.sort((a, b) => (b.financials.equity ?? 0) - (a.financials.equity ?? 0));
    }
    return copy;
  }

  private toCard(
    property: Prisma.PropertyGetPayload<{
      include: {
        leads: { include: { owner: true; assignedUser: true; scores: true } };
        mortgages: true;
        liens: true;
        taxRecords: true;
        valuationSnapshots: true;
        discoverySnapshots: true;
      };
    }>
  ): DiscoveryCard {
    const lead = property.leads[0];
    const owner = lead?.owner;
    const mortgageBalance = property.mortgages.reduce(
      (sum, mortgage) => sum + (this.number(mortgage.estimatedBalance ?? mortgage.loanAmount) ?? 0),
      0
    );
    const estimatedValue = this.number(property.valuationSnapshots[0]?.estimatedValue ?? property.estimatedValue);
    const equity = estimatedValue === null ? null : estimatedValue - mortgageBalance;
    const snapshotBadges = this.jsonArray(property.discoverySnapshots[0]?.badges);
    const badges = new Set<string>(snapshotBadges);
    if (owner?.isAbsenteeOwner) badges.add("Absentee");
    if (equity !== null && equity >= 50000) badges.add("High Equity");
    if (mortgageBalance === 0 && estimatedValue !== null) badges.add("Free & Clear");
    if (property.taxRecords[0]?.isTaxDelinquent) badges.add("Tax Delinquent");
    if (property.liens.length) badges.add("Liens");
    if (lead) badges.add("In CRM");

    return {
      propertyId: property.id,
      leadId: lead?.id,
      address: property.addressLine1,
      city: property.city,
      state: property.state,
      zip: property.zip,
      coordinates: this.coordinates(property),
      badges: [...badges],
      financials: {
        estimatedValue,
        mortgageBalance,
        equity,
        lastSalePrice: this.number(property.lastSalePrice),
        lastSaleDate: property.lastSaleDate
      },
      property: {
        beds: property.beds,
        baths: property.baths?.toString() ?? null,
        squareFeet: property.squareFeet,
        lotSize: property.lotSize,
        yearBuilt: property.yearBuilt,
        propertyType: property.propertyType
      },
      owner: {
        id: owner?.id,
        name: owner?.fullName,
        isAbsenteeOwner: owner?.isAbsenteeOwner
      },
      lead: {
        status: lead?.status,
        qualification: lead?.qualification,
        assignedUserName: lead?.assignedUser?.name
      },
      provider: {
        source: property.discoverySnapshots[0]?.provider ?? "internal_property_cache",
        cached: Boolean(property.discoverySnapshots[0])
      }
    };
  }

  private matchesFilters(card: DiscoveryCard, filters?: Record<string, unknown>) {
    if (!filters) return true;
    const hasBadge = (name: string) => card.badges.some((badge) => badge.toLowerCase() === name.toLowerCase());
    if (filters.absentee && !card.owner.isAbsenteeOwner) return false;
    if (filters.highEquity && !hasBadge("High Equity")) return false;
    if (filters.freeAndClear && !hasBadge("Free & Clear")) return false;
    if (filters.taxDelinquent && !hasBadge("Tax Delinquent")) return false;
    if (filters.liens && !hasBadge("Liens")) return false;
    if (filters.inCrm && !hasBadge("In CRM")) return false;
    return this.rangeMatches(card.financials.estimatedValue, filters.valueMin, filters.valueMax)
      && this.rangeMatches(card.financials.equity, filters.equityMin, filters.equityMax)
      && this.rangeMatches(card.property.squareFeet, filters.squareFeetMin, filters.squareFeetMax)
      && this.rangeMatches(card.property.lotSize, filters.lotSizeMin, filters.lotSizeMax)
      && this.rangeMatches(card.property.yearBuilt, filters.yearBuiltMin, filters.yearBuiltMax);
  }

  private rangeMatches(value: number | null, min: unknown, max: unknown) {
    const floor = this.optionalNumber(min);
    const ceiling = this.optionalNumber(max);
    if (floor === undefined && ceiling === undefined) return true;
    if (value === null) return false;
    if (floor !== undefined && value < floor) return false;
    if (ceiling !== undefined && value > ceiling) return false;
    return true;
  }

  private facets(cards: DiscoveryCard[]) {
    return cards.reduce<Record<string, number>>((acc, card) => {
      for (const badge of card.badges) acc[badge] = (acc[badge] ?? 0) + 1;
      return acc;
    }, {});
  }

  private clusters(cards: DiscoveryCard[]) {
    const groups = new Map<string, { latitude: number; longitude: number; count: number }>();
    for (const card of cards) {
      if (!card.coordinates) continue;
      const key = `${card.coordinates.latitude.toFixed(2)}|${card.coordinates.longitude.toFixed(2)}`;
      const existing = groups.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        groups.set(key, { ...card.coordinates, count: 1 });
      }
    }
    return [...groups.values()];
  }

  private coordinates(property: { latitude?: Prisma.Decimal | null; longitude?: Prisma.Decimal | null }) {
    const latitude = this.number(property.latitude);
    const longitude = this.number(property.longitude);
    return latitude === null || longitude === null ? null : { latitude, longitude };
  }

  private number(value: Prisma.Decimal | number | string | null | undefined) {
    if (value === null || value === undefined) return null;
    const parsed = typeof value === "number" ? value : typeof value === "string" ? Number(value) : value.toNumber();
    return Number.isFinite(parsed) ? parsed : null;
  }

  private optionalNumber(value: unknown) {
    if (value === null || value === undefined || value === "") return undefined;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }

  private jsonArray(value: Prisma.JsonValue | null | undefined) {
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
  }

  private optionalJson(value: unknown) {
    return value === undefined ? undefined : this.snapshot(value);
  }

  private snapshot(value: unknown): Prisma.InputJsonValue {
    return JSON.parse(JSON.stringify(value ?? null)) as Prisma.InputJsonValue;
  }

  private cacheKey(organizationId: string, request: Record<string, unknown>) {
    return createHash("sha256").update(JSON.stringify({ organizationId, request })).digest("hex");
  }

  private async assertPropertiesInOrg(propertyIds: string[], user: AuthenticatedUser) {
    const count = await this.prisma.property.count({
      where: { id: { in: propertyIds }, organizationId: user.organizationId }
    });
    if (count !== propertyIds.length) {
      throw new BadRequestException("Discovery selection contains properties outside this organization.");
    }
  }

  private assertPermission(user: AuthenticatedUser, permission: Permission) {
    if (!roleHasPermission(user.role, permission)) {
      throw new ForbiddenException("Your role does not include the required discovery permission.");
    }
  }

  private audit(user: AuthenticatedUser, entityType: string, entityId: string, action: string, after: Record<string, unknown>) {
    return this.prisma.auditLog.create({
      data: {
        organizationId: user.organizationId,
        userId: user.id,
        entityType,
        entityId,
        action,
        after: this.snapshot(after)
      }
    });
  }
}
