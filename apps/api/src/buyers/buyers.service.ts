import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { AuthenticatedUser } from "../common/guards/authenticated-user.type";
import { PrismaService } from "../prisma/prisma.service";
import { CreateBuyerDto } from "./dto/buyers.dto";

@Injectable()
export class BuyersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(user: AuthenticatedUser) {
    return this.prisma.buyer.findMany({
      where: { organizationId: user.organizationId, deletedAt: null },
      orderBy: [{ isActive: "desc" }, { updatedAt: "desc" }],
      include: { listMemberships: { include: { buyerList: true } } },
      take: 200
    });
  }

  async create(dto: CreateBuyerDto, user: AuthenticatedUser) {
    return this.prisma.$transaction(async (tx) => {
      const buyer = await tx.buyer.create({
        data: {
          organizationId: user.organizationId,
          name: dto.name.trim(),
          companyName: dto.companyName,
          email: dto.email,
          phone: dto.phone,
          markets: dto.markets ?? [],
          buyBox: dto.buyBox ? this.snapshot(dto.buyBox) : undefined,
          isActive: dto.isActive ?? true,
          notes: dto.notes,
          createdById: user.id,
          updatedById: user.id
        }
      });

      await tx.activityTimeline.create({
        data: {
          organizationId: user.organizationId,
          buyerId: buyer.id,
          userId: user.id,
          type: "buyer.created",
          title: "Buyer created",
          description: buyer.name,
          createdById: user.id,
          updatedById: user.id
        }
      });

      return buyer;
    });
  }

  private snapshot(value: unknown): Prisma.InputJsonValue {
    return JSON.parse(JSON.stringify(value ?? null)) as Prisma.InputJsonValue;
  }
}
