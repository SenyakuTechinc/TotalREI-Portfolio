import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AnalyticsModule } from "./analytics/analytics.module";
import { AppController } from "./app.controller";
import { BuyersModule } from "./buyers/buyers.module";
import { DealsModule } from "./deals/deals.module";
import { DiscoveryModule } from "./discovery/discovery.module";
import { DispositionModule } from "./disposition/disposition.module";
import { LeadIntakeModule } from "./lead-intake/lead-intake.module";
import { LeadsModule } from "./leads/leads.module";
import { MediaModule } from "./media/media.module";
import { PrismaModule } from "./prisma/prisma.module";
import { PropertiesModule } from "./properties/properties.module";
import { ProvidersModule } from "./providers/providers.module";
import { QuoIntakeModule } from "./quo-intake/quo-intake.module";
import { TasksModule } from "./tasks/tasks.module";
import { WebhooksModule } from "./webhooks/webhooks.module";

@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        ttl: Number(process.env.RATE_LIMIT_TTL_MS ?? 60000),
        limit: Number(process.env.RATE_LIMIT_MAX ?? 120)
      }
    ]),
    PrismaModule,
    ProvidersModule,
    QuoIntakeModule,
    LeadIntakeModule,
    DiscoveryModule,
    PropertiesModule,
    DealsModule,
    MediaModule,
    BuyersModule,
    DispositionModule,
    LeadsModule,
    TasksModule,
    AnalyticsModule,
    WebhooksModule
  ],
  controllers: [AppController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard
    }
  ]
})
export class AppModule {}
