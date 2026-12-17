import { Module } from "@nestjs/common";
import { LeadIntakeModule } from "../lead-intake/lead-intake.module";
import { ProvidersModule } from "../providers/providers.module";
import { LeadsController } from "./leads.controller";
import { LeadsService } from "./leads.service";

@Module({
  imports: [LeadIntakeModule, ProvidersModule],
  controllers: [LeadsController],
  providers: [LeadsService],
  exports: [LeadsService]
})
export class LeadsModule {}
