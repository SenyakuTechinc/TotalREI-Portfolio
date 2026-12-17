import { Injectable } from "@nestjs/common";
import { TaskStatus, UserRole } from "@prisma/client";
import { AuthenticatedUser } from "../common/guards/authenticated-user.type";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(user: AuthenticatedUser, status?: TaskStatus) {
    return this.prisma.followUpTask.findMany({
      where: {
        status,
        lead: {
          organizationId: user.organizationId,
          ...(user.role === UserRole.ACQUISITION_REP
            ? { OR: [{ assignedUserId: user.id }, { assignedUserId: null }] }
            : {})
        }
      },
      orderBy: [{ status: "asc" }, { dueDate: "asc" }],
      include: {
        assignedUser: true,
        lead: {
          include: {
            owner: true,
            property: true,
            assignedUser: true,
            scores: { orderBy: { createdAt: "desc" }, take: 1 }
          }
        }
      },
      take: 200
    });
  }
}
