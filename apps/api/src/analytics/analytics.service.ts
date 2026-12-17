import { Injectable } from "@nestjs/common";
import { LeadQualification, LeadStatus, TaskStatus, UserRole } from "@prisma/client";
import { AuthenticatedUser } from "../common/guards/authenticated-user.type";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async overview(user: AuthenticatedUser) {
    const leadWhere = this.leadScope(user);
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [totalLeads, hotLeads, followUpsDue, callsThisWeek, offersPending, pipelineValue] =
      await this.prisma.$transaction([
        this.prisma.lead.count({ where: leadWhere }),
        this.prisma.lead.count({
          where: { ...leadWhere, qualification: { in: [LeadQualification.HOT, LeadQualification.HIGH_POTENTIAL] } }
        }),
        this.prisma.followUpTask.count({
          where: {
            lead: leadWhere,
            status: TaskStatus.OPEN,
            dueDate: { lte: now }
          }
        }),
        this.prisma.call.count({
          where: {
            lead: leadWhere,
            createdAt: { gte: weekAgo }
          }
        }),
        this.prisma.lead.count({
          where: {
            ...leadWhere,
            status: { in: [LeadStatus.OFFER_MADE, LeadStatus.CONTRACT_SENT, LeadStatus.UNDER_CONTRACT] }
          }
        }),
        this.prisma.lead.aggregate({
          where: leadWhere,
          _sum: { estimatedValue: true }
        })
      ]);

    return {
      totalLeads,
      hotLeads,
      followUpsDue,
      callsThisWeek,
      offersPending,
      pipelineValue: Number(pipelineValue._sum.estimatedValue ?? 0)
    };
  }

  async pipeline(user: AuthenticatedUser) {
    const grouped = await this.prisma.lead.groupBy({
      by: ["status"],
      where: this.leadScope(user),
      _count: { status: true },
      _sum: { estimatedValue: true },
      orderBy: { status: "asc" }
    });

    return grouped.map((row) => ({
      status: row.status,
      count: row._count.status,
      estimatedValue: Number(row._sum.estimatedValue ?? 0)
    }));
  }

  async sources(user: AuthenticatedUser) {
    const grouped = await this.prisma.lead.groupBy({
      by: ["source"],
      where: this.leadScope(user),
      _count: { source: true },
      _avg: { estimatedValue: true }
    });

    return grouped.map((row) => ({
      source: row.source ?? "unknown",
      count: row._count.source,
      averageValue: Number(row._avg.estimatedValue ?? 0)
    }));
  }

  async reps(user: AuthenticatedUser) {
    const grouped = await this.prisma.lead.groupBy({
      by: ["assignedUserId"],
      where: this.leadScope(user),
      _count: { assignedUserId: true },
      _sum: { estimatedValue: true }
    });

    const users = await this.prisma.user.findMany({
      where: {
        organizationId: user.organizationId,
        id: { in: grouped.map((row) => row.assignedUserId).filter(Boolean) as string[] }
      }
    });
    const usersById = new Map(users.map((rep) => [rep.id, rep]));

    return grouped.map((row) => {
      const rep = row.assignedUserId ? usersById.get(row.assignedUserId) : null;
      return {
        assignedUserId: row.assignedUserId,
        name: rep?.name ?? "Unassigned",
        role: rep?.role ?? null,
        count: row._count.assignedUserId,
        estimatedValue: Number(row._sum.estimatedValue ?? 0)
      };
    });
  }

  async geography(user: AuthenticatedUser) {
    const leads = await this.prisma.lead.findMany({
      where: this.leadScope(user),
      select: {
        qualification: true,
        estimatedValue: true,
        property: { select: { city: true, state: true, zip: true } }
      }
    });

    const buckets = new Map<string, { city: string; state: string; zip: string; count: number; hot: number; value: number }>();
    for (const lead of leads) {
      const key = `${lead.property.city}|${lead.property.state}|${lead.property.zip}`;
      const current =
        buckets.get(key) ?? {
          city: lead.property.city,
          state: lead.property.state,
          zip: lead.property.zip,
          count: 0,
          hot: 0,
          value: 0
        };
      current.count += 1;
      current.value += Number(lead.estimatedValue ?? 0);
      if (
        lead.qualification === LeadQualification.HOT ||
        lead.qualification === LeadQualification.HIGH_POTENTIAL
      ) {
        current.hot += 1;
      }
      buckets.set(key, current);
    }

    return Array.from(buckets.values()).sort((a, b) => b.hot - a.hot || b.count - a.count);
  }

  async deals(user: AuthenticatedUser) {
    const calculations = await this.prisma.maoCalculation.findMany({
      where: { lead: this.leadScope(user) },
      orderBy: { createdAt: "desc" },
      include: {
        lead: {
          include: {
            property: true,
            owner: true
          }
        }
      },
      take: 50
    });

    const totalOffer = calculations.reduce((sum, item) => sum + Number(item.maxAllowableOffer), 0);
    const averageOffer = calculations.length ? totalOffer / calculations.length : 0;

    return {
      count: calculations.length,
      averageOffer,
      latest: calculations.slice(0, 10).map((item) => ({
        id: item.id,
        leadId: item.leadId,
        ownerName: item.lead.owner.fullName,
        propertyAddress: `${item.lead.property.addressLine1}, ${item.lead.property.city}`,
        maxAllowableOffer: Number(item.maxAllowableOffer),
        spread: Number(item.spread ?? 0),
        createdAt: item.createdAt
      }))
    };
  }

  async activity(user: AuthenticatedUser) {
    return this.prisma.leadActivity.findMany({
      where: { lead: this.leadScope(user) },
      orderBy: { createdAt: "desc" },
      include: {
        user: true,
        lead: {
          include: {
            owner: true,
            property: true,
            assignedUser: true
          }
        }
      },
      take: 25
    });
  }

  private leadScope(user: AuthenticatedUser) {
    if (user.role === UserRole.ACQUISITION_REP) {
      return {
        organizationId: user.organizationId,
        OR: [{ assignedUserId: user.id }, { assignedUserId: null }]
      };
    }

    return { organizationId: user.organizationId };
  }
}
