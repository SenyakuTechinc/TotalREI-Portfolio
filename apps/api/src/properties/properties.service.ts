import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, UserRole } from "@prisma/client";
import { AuthenticatedUser } from "../common/guards/authenticated-user.type";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class PropertiesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(user: AuthenticatedUser) {
    const properties = await this.prisma.property.findMany({
      where: this.propertyAccessWhere(user),
      orderBy: [{ updatedAt: "desc" }, { createdAt: "desc" }],
      include: {
        leads: {
          orderBy: { updatedAt: "desc" },
          take: 1,
          include: { owner: true, assignedUser: true, scores: { orderBy: { createdAt: "desc" }, take: 1 } }
        },
        valuationSnapshots: { where: { deletedAt: null }, orderBy: { effectiveAt: "desc" }, take: 1 },
        mortgages: { where: { deletedAt: null, isOpen: true }, orderBy: { createdAt: "desc" }, take: 3 },
        mediaAssets: { where: { deletedAt: null }, orderBy: { createdAt: "desc" }, take: 1 },
        deals: { where: { deletedAt: null }, orderBy: { updatedAt: "desc" }, take: 1 }
      },
      take: 200
    });
    return properties.map((property) => this.sanitizePropertyResponse(property, user));
  }

  async findOne(id: string, user: AuthenticatedUser) {
    const property = await this.loadProperty(id, user);
    return this.sanitizePropertyResponse(property, user);
  }

  async research(id: string, user: AuthenticatedUser) {
    await this.loadProperty(id, user);
    return {
      characteristics: await this.prisma.propertyCharacteristic.findFirst({
        where: { propertyId: id, organizationId: user.organizationId, deletedAt: null },
        orderBy: { updatedAt: "desc" }
      }),
      taxRecords: await this.prisma.propertyTaxRecord.findMany({
        where: { propertyId: id, organizationId: user.organizationId, deletedAt: null },
        orderBy: { taxYear: "desc" },
        take: 10
      }),
      mortgages: await this.prisma.propertyMortgage.findMany({
        where: { propertyId: id, organizationId: user.organizationId, deletedAt: null },
        orderBy: [{ isOpen: "desc" }, { recordingDate: "desc" }]
      }),
      liens: await this.prisma.propertyLien.findMany({
        where: { propertyId: id, organizationId: user.organizationId, deletedAt: null },
        orderBy: [{ isOpen: "desc" }, { recordingDate: "desc" }]
      }),
      transfers: await this.prisma.propertyTransfer.findMany({
        where: { propertyId: id, organizationId: user.organizationId, deletedAt: null },
        orderBy: [{ saleDate: "desc" }, { recordingDate: "desc" }],
        take: 20
      })
    };
  }

  async value(id: string, user: AuthenticatedUser) {
    const property = await this.loadProperty(id, user);
    const valuations = await this.prisma.propertyValuationSnapshot.findMany({
      where: { propertyId: id, organizationId: user.organizationId, deletedAt: null },
      orderBy: { effectiveAt: "desc" },
      take: 12
    });
    const latest = valuations[0];
    return {
      estimatedValue: latest?.estimatedValue ?? property.estimatedValue,
      arv: latest?.arv,
      lowValue: latest?.lowValue,
      highValue: latest?.highValue,
      confidenceScore: latest?.confidenceScore,
      history: valuations
    };
  }

  async debt(id: string, user: AuthenticatedUser) {
    const property = await this.loadProperty(id, user);
    const [mortgages, liens] = await Promise.all([
      this.prisma.propertyMortgage.findMany({
        where: { propertyId: id, organizationId: user.organizationId, deletedAt: null },
        orderBy: [{ isOpen: "desc" }, { recordingDate: "desc" }]
      }),
      this.prisma.propertyLien.findMany({
        where: { propertyId: id, organizationId: user.organizationId, deletedAt: null },
        orderBy: [{ isOpen: "desc" }, { recordingDate: "desc" }]
      })
    ]);
    const mortgageBalance = mortgages.reduce(
      (sum, mortgage) => sum + (this.number(mortgage.estimatedBalance ?? mortgage.loanAmount) ?? 0),
      0
    );
    const lienBalance = liens.reduce((sum, lien) => sum + (this.number(lien.amount) ?? 0), 0);
    const estimatedValue = this.number(property.estimatedValue);
    return {
      mortgageBalance,
      lienBalance,
      estimatedDebt: mortgageBalance + lienBalance,
      estimatedEquity: estimatedValue === null ? null : estimatedValue - mortgageBalance - lienBalance,
      mortgages,
      liens
    };
  }

  async comps(id: string, user: AuthenticatedUser) {
    await this.loadProperty(id, user);
    const [propertyComps, legacyComps] = await Promise.all([
      this.prisma.propertyComp.findMany({
        where: { subjectPropertyId: id, organizationId: user.organizationId, deletedAt: null },
        orderBy: [{ saleDate: "desc" }, { createdAt: "desc" }],
        take: 25
      }),
      this.prisma.comparableProperty.findMany({
        where: { lead: { propertyId: id, organizationId: user.organizationId } },
        orderBy: [{ saleDate: "desc" }, { createdAt: "desc" }],
        take: 25
      })
    ]);
    return { propertyComps, legacyLeadComps: legacyComps };
  }

  async media(id: string, user: AuthenticatedUser) {
    await this.loadProperty(id, user);
    const media = await this.prisma.mediaAsset.findMany({
      where: { propertyId: id, organizationId: user.organizationId, deletedAt: null },
      orderBy: { createdAt: "desc" },
      include: {
        analysisResults: { orderBy: { createdAt: "desc" }, take: 1 }
      },
      take: 50
    });
    return media.map((asset) => this.redactMediaAsset(asset));
  }

  async activity(id: string, user: AuthenticatedUser) {
    await this.loadProperty(id, user);
    const [timeline, legacyActivities] = await Promise.all([
      this.prisma.activityTimeline.findMany({
        where: { propertyId: id, organizationId: user.organizationId, deletedAt: null },
        orderBy: { occurredAt: "desc" },
        take: 100
      }),
      this.prisma.leadActivity.findMany({
        where: { lead: { propertyId: id, organizationId: user.organizationId } },
        orderBy: { createdAt: "desc" },
        include: { user: true },
        take: 50
      })
    ]);
    return { timeline, legacyActivities };
  }

  private async loadProperty(id: string, user: AuthenticatedUser) {
    const property = await this.prisma.property.findFirst({
      where: this.propertyAccessWhere(user, id),
      include: {
        leads: {
          orderBy: { updatedAt: "desc" },
          include: {
            owner: { include: { contacts: true } },
            assignedUser: true,
            scores: { orderBy: { createdAt: "desc" }, take: 1 },
            followUpTasks: { orderBy: { dueDate: "asc" }, take: 5 },
            calls: { orderBy: { createdAt: "desc" }, take: 5 }
          }
        },
        characteristics: { where: { deletedAt: null }, orderBy: { updatedAt: "desc" }, take: 1 },
        valuationSnapshots: { where: { deletedAt: null }, orderBy: { effectiveAt: "desc" }, take: 5 },
        mortgages: { where: { deletedAt: null }, orderBy: { recordingDate: "desc" }, take: 5 },
        liens: { where: { deletedAt: null }, orderBy: { recordingDate: "desc" }, take: 5 },
        taxRecords: { where: { deletedAt: null }, orderBy: { taxYear: "desc" }, take: 5 },
        transfers: { where: { deletedAt: null }, orderBy: { saleDate: "desc" }, take: 5 },
        mediaAssets: { where: { deletedAt: null }, orderBy: { createdAt: "desc" }, take: 6 },
        deals: { where: { deletedAt: null }, orderBy: { updatedAt: "desc" }, take: 5 }
      }
    });
    if (!property) throw new NotFoundException("Property not found.");
    return property;
  }

  private propertyAccessWhere(user: AuthenticatedUser, id?: string): Prisma.PropertyWhereInput {
    const and: Prisma.PropertyWhereInput[] = [{ organizationId: user.organizationId }];
    if (id) and.push({ id });
    if (this.isAssignedOnly(user.role)) {
      and.push({
        OR: [
          { leads: { some: { assignedUserId: user.id } } },
          { deals: { some: { assignedUserId: user.id, deletedAt: null } } },
          { mediaAssets: { some: { uploadedById: user.id, deletedAt: null } } }
        ]
      });
    }
    return { AND: and };
  }

  private isAssignedOnly(role: UserRole) {
    return role === UserRole.ACQUISITION_REP || role === UserRole.FIELD_REP;
  }

  private sanitizePropertyResponse<T extends { mediaAssets?: Array<{ storageKey: string }>; leads?: Array<any> }>(
    property: T,
    user: AuthenticatedUser
  ): T {
    const cloned = this.snapshot(property) as T;
    cloned.mediaAssets = cloned.mediaAssets?.map((asset) => this.redactMediaAsset(asset));
    return this.maskForViewer(cloned, user);
  }

  private redactMediaAsset<T extends { storageKey: string }>(asset: T): T {
    return { ...asset, storageKey: "[private]" };
  }

  private maskForViewer<T extends { leads?: Array<any> }>(
    property: T,
    user: AuthenticatedUser
  ): T {
    if (user.role !== UserRole.VIEWER) return property;
    const cloned = this.snapshot(property) as T;
    cloned.leads?.forEach((lead: { owner?: { contacts?: Array<{ value: string }> }; calls?: Array<{ transcript?: string | null; recordingUrl?: string | null }> }) => {
      lead.owner?.contacts?.forEach((contact: { value: string }) => {
        contact.value = this.maskContact(contact.value);
      });
      lead.calls?.forEach((call: { transcript?: string | null; recordingUrl?: string | null }) => {
        call.transcript = null;
        call.recordingUrl = null;
      });
    });
    return cloned;
  }

  private maskContact(value: string) {
    if (value.includes("@")) {
      const [name, domain] = value.split("@");
      return `${name.slice(0, 1)}***@${domain}`;
    }
    const last4 = value.replace(/\D/g, "").slice(-4);
    return `+1******${last4}`;
  }

  private number(value: Prisma.Decimal | number | string | null | undefined) {
    if (value === null || value === undefined) return null;
    const parsed = typeof value === "number" ? value : typeof value === "string" ? Number(value) : value.toNumber();
    return Number.isFinite(parsed) ? parsed : null;
  }

  private snapshot(value: unknown): Prisma.InputJsonValue {
    return JSON.parse(JSON.stringify(value ?? null)) as Prisma.InputJsonValue;
  }
}
