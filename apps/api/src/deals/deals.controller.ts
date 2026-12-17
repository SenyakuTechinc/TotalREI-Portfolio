import { Body, Controller, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { Permission } from "../business/permissions";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { AuthenticatedUser } from "../common/guards/authenticated-user.type";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { Permissions } from "../common/guards/permissions.decorator";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { DealsService } from "./deals.service";
import { CreateDealDto, CreateOfferDto, UpsertDealAnalysisDto } from "./dto/deals.dto";

@Controller("deals")
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class DealsController {
  constructor(private readonly dealsService: DealsService) {}

  @Get()
  @Permissions(Permission.DealRead)
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.dealsService.list(user);
  }

  @Post()
  @Permissions(Permission.DealCreate)
  create(@Body() dto: CreateDealDto, @CurrentUser() user: AuthenticatedUser) {
    return this.dealsService.create(dto, user);
  }

  @Get(":id/analysis")
  @Permissions(Permission.DealRead)
  analysis(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.dealsService.analysis(id, user);
  }

  @Patch(":id/analysis")
  @Permissions(Permission.DealUpdate)
  upsertAnalysis(@Param("id") id: string, @Body() dto: UpsertDealAnalysisDto, @CurrentUser() user: AuthenticatedUser) {
    return this.dealsService.upsertAnalysis(id, dto, user);
  }

  @Post(":id/offers")
  @Permissions(Permission.DealCreateOffer)
  createOffer(@Param("id") id: string, @Body() dto: CreateOfferDto, @CurrentUser() user: AuthenticatedUser) {
    return this.dealsService.createOffer(id, dto, user);
  }
}
