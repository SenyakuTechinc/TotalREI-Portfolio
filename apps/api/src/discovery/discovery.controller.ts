import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { Permission } from "../business/permissions";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { AuthenticatedUser } from "../common/guards/authenticated-user.type";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { Permissions } from "../common/guards/permissions.decorator";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { DiscoveryService } from "./discovery.service";
import { DiscoveryBulkDto, DiscoverySearchDto, SaveDiscoverySearchDto } from "./dto/discovery.dto";

@Controller("leads/discovery")
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class DiscoveryController {
  constructor(private readonly discoveryService: DiscoveryService) {}

  @Post("search")
  @Permissions(Permission.DiscoveryRead)
  search(@Body() dto: DiscoverySearchDto, @CurrentUser() user: AuthenticatedUser) {
    return this.discoveryService.search(dto, user);
  }

  @Post("save")
  @Permissions(Permission.DiscoverySave)
  save(@Body() dto: SaveDiscoverySearchDto, @CurrentUser() user: AuthenticatedUser) {
    return this.discoveryService.save(dto, user);
  }

  @Get("saved")
  @Permissions(Permission.DiscoveryRead)
  saved(@CurrentUser() user: AuthenticatedUser) {
    return this.discoveryService.saved(user);
  }

  @Post("bulk")
  @Permissions(Permission.DiscoveryRead)
  bulk(@Body() dto: DiscoveryBulkDto, @CurrentUser() user: AuthenticatedUser) {
    return this.discoveryService.bulk(dto, user);
  }

  @Post(":propertyId/convert")
  @Permissions(Permission.DiscoveryConvert)
  convert(@Param("propertyId") propertyId: string, @CurrentUser() user: AuthenticatedUser) {
    return this.discoveryService.convert(propertyId, user);
  }
}
