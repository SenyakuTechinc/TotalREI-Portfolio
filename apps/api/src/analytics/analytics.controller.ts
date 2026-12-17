import { Controller, Get, UseGuards } from "@nestjs/common";
import { Permission } from "../business/permissions";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { AuthenticatedUser } from "../common/guards/authenticated-user.type";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { Permissions } from "../common/guards/permissions.decorator";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { AnalyticsService } from "./analytics.service";

@Controller("analytics")
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Permissions(Permission.AnalyticsRead)
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get("overview")
  overview(@CurrentUser() user: AuthenticatedUser) {
    return this.analyticsService.overview(user);
  }

  @Get("pipeline")
  pipeline(@CurrentUser() user: AuthenticatedUser) {
    return this.analyticsService.pipeline(user);
  }

  @Get("sources")
  sources(@CurrentUser() user: AuthenticatedUser) {
    return this.analyticsService.sources(user);
  }

  @Get("reps")
  reps(@CurrentUser() user: AuthenticatedUser) {
    return this.analyticsService.reps(user);
  }

  @Get("geography")
  geography(@CurrentUser() user: AuthenticatedUser) {
    return this.analyticsService.geography(user);
  }

  @Get("deals")
  deals(@CurrentUser() user: AuthenticatedUser) {
    return this.analyticsService.deals(user);
  }

  @Get("activity")
  activity(@CurrentUser() user: AuthenticatedUser) {
    return this.analyticsService.activity(user);
  }
}
