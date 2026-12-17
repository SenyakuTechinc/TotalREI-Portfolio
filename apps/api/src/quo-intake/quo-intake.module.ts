import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module";
import { ProvidersModule } from "../providers/providers.module";
import { NotificationService } from "../providers/notifications/notification.service";
import { QuoApiClient } from "../providers/quo/quo-api.client";
import { QUO_API_CLIENT } from "../providers/quo/quo-tokens";
import { QuoIntakeService } from "./quo-intake.service";
import { QuoWebhookController } from "./quo-webhook.controller";

@Module({
  imports: [PrismaModule, ProvidersModule],
  controllers: [QuoWebhookController],
  providers: [
    QuoIntakeService,
    NotificationService,
    {
      provide: QUO_API_CLIENT,
      useFactory: () => {
        if (!process.env.QUO_API_KEY) return null;
        return new QuoApiClient(
          process.env.QUO_API_KEY,
          process.env.QUO_API_BASE_URL ?? "https://api.quo.com",
          process.env.QUO_WEBHOOK_API_VERSION ?? "2026-03-30"
        );
      }
    }
  ],
  exports: [QuoIntakeService]
})
export class QuoIntakeModule {}
