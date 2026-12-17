import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { DealStatus, Prisma, UserRole } from "@prisma/client";
import { AuthenticatedUser } from "../common/guards/authenticated-user.type";
import { PrismaService } from "../prisma/prisma.service";
import { CreateDealDto, CreateOfferDto, UpsertDealAnalysisDto } from "./dto/deals.dto";

@Injectable()
export class DealsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(user: AuthenticatedUser) {
    return this.prisma.deal.findMany({
      where: this.dealAccessWhere(user),
      orderBy: { updatedAt: "desc" },
      include: {
        property: true,
        lead: { include: { owner: true } },
        analyses: { orderBy: { createdAt: "desc" }, take: 1 },
        offers: { orderBy: { createdAt: "desc" }, take: 3 }
      },
      take: 100
    });
  }

  async create(dto: CreateDealDto, user: AuthenticatedUser) {
    const property = await this.prisma.property.findFirst({
      where: this.propertyAccessWhere(dto.propertyId, user),
      include: { leads: { include: { owner: true }, take: 1 } }
    });
    if (!property) throw new NotFoundException("Property not found.");

    const lead = dto.leadId
      ? await this.prisma.lead.findFirst({
          where: this.leadAccessWhere(dto.leadId, property.id, user),
          include: { owner: true }
        })
      : property.leads[0];
    if (dto.leadId && !lead) throw new BadRequestException("Lead does not belong to this property.");

    const title = dto.title ?? `${property.addressLine1}, ${property.city}`;
    return this.prisma.$transaction(async (tx) => {
      const deal = await tx.deal.create({
        data: {
          organizationId: user.organizationId,
          propertyId: property.id,
          leadId: lead?.id,
          ownerId: lead?.ownerId,
          title,
          status: dto.status ?? DealStatus.ANALYZING,
          exitStrategy: dto.exitStrategy,
          notes: dto.notes,
          assignedUserId: user.id,
          createdById: user.id,
          updatedById: user.id
        },
        include: { property: true, lead: { include: { owner: true } } }
      });

      await tx.activityTimeline.create({
        data: {
          organizationId: user.organizationId,
          leadId: deal.leadId,
          propertyId: deal.propertyId,
          ownerId: deal.ownerId,
          dealId: deal.id,
          userId: user.id,
          type: "deal.created",
          title: "Deal created",
          description: title,
          createdById: user.id,
          updatedById: user.id
        }
      });

      await tx.auditLog.create({
        data: {
          organizationId: user.organizationId,
          userId: user.id,
          entityType: "Deal",
          entityId: deal.id,
          action: "deal_create",
          after: this.snapshot({ propertyId: property.id, leadId: lead?.id, title })
        }
      });

      return deal;
    });
  }

  async analysis(id: string, user: AuthenticatedUser) {
    await this.loadDeal(id, user);
    return this.prisma.dealAnalysis.findMany({
      where: { dealId: id, organizationId: user.organizationId, deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 10
    });
  }

  async upsertAnalysis(id: string, dto: UpsertDealAnalysisDto, user: AuthenticatedUser) {
    const deal = await this.loadDeal(id, user);
    return this.prisma.$transaction(async (tx) => {
      const analysis = await tx.dealAnalysis.create({
        data: {
          organizationId: user.organizationId,
          dealId: id,
          arv: dto.arv,
          mao: dto.mao,
          repairEstimate: dto.repairEstimate,
          equity: dto.equity,
          mortgageBalance: dto.mortgageBalance,
          offerLow: dto.offerLow,
          offerHigh: dto.offerHigh,
          exitStrategy: dto.exitStrategy,
          confidenceScore: dto.confidenceScore,
          inputs: dto.inputs ? this.snapshot(dto.inputs) : undefined,
          createdById: user.id,
          updatedById: user.id
        }
      });

      await tx.deal.update({
        where: { id },
        data: {
          status: DealStatus.OFFER_READY,
          exitStrategy: dto.exitStrategy ?? deal.exitStrategy,
          updatedById: user.id
        }
      });

      await tx.activityTimeline.create({
        data: {
          organizationId: user.organizationId,
          leadId: deal.leadId,
          propertyId: deal.propertyId,
          ownerId: deal.ownerId,
          dealId: deal.id,
          userId: user.id,
          type: "deal.analysis_updated",
          title: "Deal analysis updated",
          description: dto.mao ? `MAO ${dto.mao}` : undefined,
          metadata: this.snapshot({ analysisId: analysis.id }),
          createdById: user.id,
          updatedById: user.id
        }
      });

      return analysis;
    });
  }

  async createOffer(id: string, dto: CreateOfferDto, user: AuthenticatedUser) {
    const deal = await this.loadDeal(id, user);
    return this.prisma.$transaction(async (tx) => {
      const offer = await tx.offer.create({
        data: {
          organizationId: user.organizationId,
          dealId: id,
          leadId: deal.leadId,
          amount: dto.amount,
          status: dto.status,
          sellerName: dto.sellerName,
          buyerName: dto.buyerName,
          terms: dto.terms ? this.snapshot(dto.terms) : undefined,
          createdById: user.id,
          updatedById: user.id
        }
      });

      await tx.activityTimeline.create({
        data: {
          organizationId: user.organizationId,
          leadId: deal.leadId,
          propertyId: deal.propertyId,
          ownerId: deal.ownerId,
          dealId: deal.id,
          offerId: offer.id,
          userId: user.id,
          type: "offer.created",
          title: "Offer created",
          description: `Offer amount ${dto.amount}`,
          createdById: user.id,
          updatedById: user.id
        }
      });

      await tx.auditLog.create({
        data: {
          organizationId: user.organizationId,
          userId: user.id,
          entityType: "Offer",
          entityId: offer.id,
          action: "offer_create",
          after: this.snapshot({ dealId: id, amount: dto.amount, status: offer.status })
        }
      });

      return offer;
    });
  }

  private async loadDeal(id: string, user: AuthenticatedUser) {
    const deal = await this.prisma.deal.findFirst({
      where: this.dealAccessWhere(user, id)
    });
    if (!deal) throw new NotFoundException("Deal not found.");
    return deal;
  }

  private dealAccessWhere(user: AuthenticatedUser, id?: string): Prisma.DealWhereInput {
    const and: Prisma.DealWhereInput[] = [{ organizationId: user.organizationId, deletedAt: null }];
    if (id) and.push({ id });
    if (this.isAssignedOnly(user.role)) {
      and.push({ OR: [{ assignedUserId: user.id }, { lead: { assignedUserId: user.id } }] });
    }
    return { AND: and };
  }

  private propertyAccessWhere(id: string, user: AuthenticatedUser): Prisma.PropertyWhereInput {
    const and: Prisma.PropertyWhereInput[] = [{ id, organizationId: user.organizationId }];
    if (this.isAssignedOnly(user.role)) {
      and.push({
        OR: [
          { leads: { some: { assignedUserId: user.id } } },
          { deals: { some: { assignedUserId: user.id, deletedAt: null } } }
        ]
      });
    }
    return { AND: and };
  }

  private leadAccessWhere(id: string, propertyId: string, user: AuthenticatedUser): Prisma.LeadWhereInput {
    const and: Prisma.LeadWhereInput[] = [{ id, propertyId, organizationId: user.organizationId }];
    if (this.isAssignedOnly(user.role)) and.push({ assignedUserId: user.id });
    return { AND: and };
  }

  private isAssignedOnly(role: UserRole) {
    return role === UserRole.ACQUISITION_REP || role === UserRole.FIELD_REP;
  }

  private snapshot(value: unknown): Prisma.InputJsonValue {
    return JSON.parse(JSON.stringify(value ?? null)) as Prisma.InputJsonValue;
  }
}
