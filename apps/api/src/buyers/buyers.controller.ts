import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { Permission } from "../business/permissions";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { AuthenticatedUser } from "../common/guards/authenticated-user.type";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { Permissions } from "../common/guards/permissions.decorator";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { BuyersService } from "./buyers.service";
import { CreateBuyerDto } from "./dto/buyers.dto";

@Controller("buyers")
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class BuyersController {
  constructor(private readonly buyersService: BuyersService) {}

  @Get()
  @Permissions(Permission.BuyerRead)
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.buyersService.list(user);
  }

  @Post()
  @Permissions(Permission.BuyerManage)
  create(@Body() dto: CreateBuyerDto, @CurrentUser() user: AuthenticatedUser) {
    return this.buyersService.create(dto, user);
  }
}
