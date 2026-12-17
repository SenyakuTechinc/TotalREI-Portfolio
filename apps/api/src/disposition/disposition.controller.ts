import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { Permission } from "../business/permissions";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { AuthenticatedUser } from "../common/guards/authenticated-user.type";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { Permissions } from "../common/guards/permissions.decorator";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { DispositionService } from "./disposition.service";
import { CreateDispositionCampaignDto, CreateInvestorPacketDto } from "./dto/disposition.dto";

@Controller("disposition")
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class DispositionController {
  constructor(private readonly dispositionService: DispositionService) {}

  @Get("campaigns")
  @Permissions(Permission.DispositionRead)
  campaigns(@CurrentUser() user: AuthenticatedUser) {
    return this.dispositionService.campaigns(user);
  }

  @Post("campaigns")
  @Permissions(Permission.DispositionSend)
  createCampaign(@Body() dto: CreateDispositionCampaignDto, @CurrentUser() user: AuthenticatedUser) {
    return this.dispositionService.createCampaign(dto, user);
  }

  @Post(":id/investor-packet")
  @Permissions(Permission.DispositionSend)
  createInvestorPacket(
    @Param("id") id: string,
    @Body() dto: CreateInvestorPacketDto,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.dispositionService.createInvestorPacket(id, dto, user);
  }

  @Get(":id/events")
  @Permissions(Permission.DispositionRead)
  events(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.dispositionService.events(id, user);
  }
}
