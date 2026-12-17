import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { InvestorPacketEventType, InvestorPacketStatus, Prisma } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { AuthenticatedUser } from "../common/guards/authenticated-user.type";
import { PrismaService } from "../prisma/prisma.service";
import { CreateDispositionCampaignDto, CreateInvestorPacketDto } from "./dto/disposition.dto";

@Injectable()
export class DispositionService {
  constructor(private readonly prisma: PrismaService) {}

  async campaigns(user: AuthenticatedUser) {
    return this.prisma.dispositionCampaign.findMany({
      where: { organizationId: user.organizationId, deletedAt: null },
      orderBy: { updatedAt: "desc" },
      include: {
        deal: { include: { property: true } },
        buyerList: true,
        investorPackets: { orderBy: { createdAt: "desc" }, take: 3 },
        events: { orderBy: { occurredAt: "desc" }, take: 5 }
      },
      take: 100
    });
  }

  async createCampaign(dto: CreateDispositionCampaignDto, user: AuthenticatedUser) {
    if (dto.dealId) await this.assertDeal(dto.dealId, user);
    if (dto.buyerListId) await this.assertBuyerList(dto.buyerListId, user);

    return this.prisma.$transaction(async (tx) => {
      const campaign = await tx.dispositionCampaign.create({
        data: {
          organizationId: user.organizationId,
          dealId: dto.dealId,
          buyerListId: dto.buyerListId,
          name: dto.name,
          subject: dto.subject,
          message: dto.message,
          metadata: dto.metadata ? this.snapshot(dto.metadata) : undefined,
          createdById: user.id,
          updatedById: user.id
        }
      });

      await tx.activityTimeline.create({
        data: {
          organizationId: user.organizationId,
          dealId: dto.dealId,
          dispositionCampaignId: campaign.id,
          userId: user.id,
          type: "disposition.campaign_created",
          title: "Disposition campaign created",
          description: campaign.name,
          createdById: user.id,
          updatedById: user.id
        }
      });

      return campaign;
    });
  }

  async createInvestorPacket(campaignId: string, dto: CreateInvestorPacketDto, user: AuthenticatedUser) {
    const campaign = await this.prisma.dispositionCampaign.findFirst({
      where: { id: campaignId, organizationId: user.organizationId, deletedAt: null }
    });
    if (!campaign) throw new NotFoundException("Disposition campaign not found.");
    const dealId = dto.dealId ?? campaign.dealId;
    if (!dealId) throw new BadRequestException("Investor packet requires a deal.");
    await this.assertDeal(dealId, user);

    return this.prisma.$transaction(async (tx) => {
      const packet = await tx.investorPacket.create({
        data: {
          organizationId: user.organizationId,
          dealId,
          campaignId: campaign.id,
          publicSlug: randomUUID(),
          title: dto.title,
          summary: dto.summary,
          content: dto.content ? this.snapshot(dto.content) : undefined,
          status: InvestorPacketStatus.GENERATED,
          createdById: user.id,
          updatedById: user.id
        }
      });

      const event = await tx.investorPacketEvent.create({
        data: {
          organizationId: user.organizationId,
          investorPacketId: packet.id,
          campaignId: campaign.id,
          eventType: InvestorPacketEventType.CREATED,
          metadata: this.snapshot({ title: packet.title }),
          createdById: user.id,
          updatedById: user.id
        }
      });

      await tx.auditLog.create({
        data: {
          organizationId: user.organizationId,
          userId: user.id,
          entityType: "InvestorPacket",
          entityId: packet.id,
          action: "investor_packet_generated",
          after: this.snapshot({ campaignId: campaign.id, dealId })
        }
      });

      return { packet, event };
    });
  }

  async events(campaignId: string, user: AuthenticatedUser) {
    const campaign = await this.prisma.dispositionCampaign.findFirst({
      where: { id: campaignId, organizationId: user.organizationId, deletedAt: null }
    });
    if (!campaign) throw new NotFoundException("Disposition campaign not found.");
    return this.prisma.investorPacketEvent.findMany({
      where: { campaignId, organizationId: user.organizationId, deletedAt: null },
      orderBy: { occurredAt: "desc" },
      include: { investorPacket: true, buyer: true },
      take: 200
    });
  }

  private async assertDeal(dealId: string, user: AuthenticatedUser) {
    const count = await this.prisma.deal.count({
      where: { id: dealId, organizationId: user.organizationId, deletedAt: null }
    });
    if (!count) throw new BadRequestException("Deal is outside this organization.");
  }

  private async assertBuyerList(buyerListId: string, user: AuthenticatedUser) {
    const count = await this.prisma.buyerList.count({
      where: { id: buyerListId, organizationId: user.organizationId, deletedAt: null }
    });
    if (!count) throw new BadRequestException("Buyer list is outside this organization.");
  }

  private snapshot(value: unknown): Prisma.InputJsonValue {
    return JSON.parse(JSON.stringify(value ?? null)) as Prisma.InputJsonValue;
  }
}
