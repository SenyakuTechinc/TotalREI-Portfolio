import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { Permission } from "../business/permissions";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { AuthenticatedUser } from "../common/guards/authenticated-user.type";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { Permissions } from "../common/guards/permissions.decorator";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { TasksService } from "./tasks.service";

@Controller("tasks")
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Permissions(Permission.LeadRead)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query("status") status?: "OPEN" | "COMPLETED" | "CANCELLED"
  ) {
    return this.tasksService.findAll(user, status);
  }
}
