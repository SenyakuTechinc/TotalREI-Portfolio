import { Module } from "@nestjs/common";
import { ProvidersModule } from "../providers/providers.module";
import { LeadIntakeService } from "./lead-intake.service";

@Module({
  imports: [ProvidersModule],
  providers: [LeadIntakeService],
  exports: [LeadIntakeService]
})
export class LeadIntakeModule {}
