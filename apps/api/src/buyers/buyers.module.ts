import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module";
import { BuyersController } from "./buyers.controller";
import { BuyersService } from "./buyers.service";

@Module({
  imports: [PrismaModule],
  controllers: [BuyersController],
  providers: [BuyersService],
  exports: [BuyersService]
})
export class BuyersModule {}
