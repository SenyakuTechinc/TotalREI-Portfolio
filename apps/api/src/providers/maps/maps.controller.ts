import { Controller, Get, Inject, Query, UseGuards } from "@nestjs/common";
import { Permission } from "../../business/permissions";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { Permissions } from "../../common/guards/permissions.decorator";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { MAPS_PROVIDER } from "../provider-tokens";
import { AddressAutocompleteQueryDto, NormalizeAddressQueryDto } from "./dto/maps-query.dto";
import { MapsProvider } from "./maps-provider.interface";

@Controller("maps")
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class MapsController {
  constructor(@Inject(MAPS_PROVIDER) private readonly mapsProvider: MapsProvider) {}

  @Get("autocomplete")
  @Permissions(Permission.LeadRead)
  autocomplete(@Query() query: AddressAutocompleteQueryDto) {
    return this.mapsProvider.autocomplete(query);
  }

  @Get("normalize")
  @Permissions(Permission.LeadRead)
  normalize(@Query() query: NormalizeAddressQueryDto) {
    return this.mapsProvider.normalizeAddress(query);
  }

  @Get("geocode")
  @Permissions(Permission.LeadRead)
  geocode(@Query() query: NormalizeAddressQueryDto) {
    return this.mapsProvider.geocode(query);
  }
}
