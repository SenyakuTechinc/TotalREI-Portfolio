import { Module } from "@nestjs/common";
import { LeadsModule } from "../leads/leads.module";
import { TwilioWebhookController } from "./twilio-webhook.controller";

@Module({
  imports: [LeadsModule],
  controllers: [TwilioWebhookController]
})
export class WebhooksModule {}
