import { Controller, Get, Param, UseGuards } from "@nestjs/common";
import { Permission } from "../business/permissions";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { AuthenticatedUser } from "../common/guards/authenticated-user.type";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { Permissions } from "../common/guards/permissions.decorator";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { PropertiesService } from "./properties.service";

@Controller("properties")
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Permissions(Permission.PropertyRead)
export class PropertiesController {
  constructor(private readonly propertiesService: PropertiesService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.propertiesService.list(user);
  }

  @Get(":id")
  findOne(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.propertiesService.findOne(id, user);
  }

  @Get(":id/research")
  research(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.propertiesService.research(id, user);
  }

  @Get(":id/value")
  value(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.propertiesService.value(id, user);
  }

  @Get(":id/debt")
  debt(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.propertiesService.debt(id, user);
  }

  @Get(":id/comps")
  comps(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.propertiesService.comps(id, user);
  }

  @Get(":id/media")
  media(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.propertiesService.media(id, user);
  }

  @Get(":id/activity")
  activity(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.propertiesService.activity(id, user);
  }
}
