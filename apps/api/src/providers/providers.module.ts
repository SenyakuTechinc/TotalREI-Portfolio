import { Module } from "@nestjs/common";
import { FakeAiProvider } from "./ai/fake-ai.provider";
import { OpenAiProvider } from "./ai/openai-ai.provider";
import { FakeMapsProvider } from "./maps/fake-maps.provider";
import { GoogleMapsProvider } from "./maps/google-maps.provider";
import { MapsController } from "./maps/maps.controller";
import { MockStorageProvider } from "./object-storage/mock-storage.provider";
import { AI_PROVIDER, MAPS_PROVIDER, QUEUE_PROVIDER, STORAGE_PROVIDER, VOICE_PROVIDER } from "./provider-tokens";
import { InMemoryQueueProvider } from "./queue/in-memory-queue.provider";
import { FakeVoiceProvider } from "./voice/fake-voice.provider";
import { TwilioVoiceProvider } from "./voice/twilio-voice.provider";

@Module({
  controllers: [MapsController],
  providers: [
    {
      provide: MAPS_PROVIDER,
      useFactory: () => {
        const provider = process.env.MAPS_PROVIDER ?? (process.env.GOOGLE_MAPS_API_KEY ? "google" : "fake");
        if (provider === "google") {
          const apiKey = requiredEnv("GOOGLE_MAPS_API_KEY", "MAPS_PROVIDER=google");
          return new GoogleMapsProvider(apiKey);
        }
        return new FakeMapsProvider();
      }
    },
    {
      provide: VOICE_PROVIDER,
      useFactory: () => {
        const provider = process.env.VOICE_PROVIDER ?? (process.env.TWILIO_ACCOUNT_SID ? "twilio" : "fake");
        if (provider === "twilio") {
          return new TwilioVoiceProvider(
            requiredEnv("TWILIO_ACCOUNT_SID", "VOICE_PROVIDER=twilio"),
            requiredEnv("TWILIO_AUTH_TOKEN", "VOICE_PROVIDER=twilio"),
            requiredEnv("TWILIO_FROM_NUMBER", "VOICE_PROVIDER=twilio"),
            requiredEnv("TWILIO_CALL_TWIML_URL", "VOICE_PROVIDER=twilio")
          );
        }
        return new FakeVoiceProvider();
      }
    },
    {
      provide: AI_PROVIDER,
      useFactory: () => {
        const provider = process.env.AI_PROVIDER ?? (process.env.OPENAI_API_KEY ? "openai" : "fake");
        if (provider === "openai") {
          return new OpenAiProvider(
            requiredEnv("OPENAI_API_KEY", "AI_PROVIDER=openai"),
            process.env.OPENAI_MODEL ?? "gpt-5.4-mini"
          );
        }
        return new FakeAiProvider();
      }
    },
    {
      provide: STORAGE_PROVIDER,
      useFactory: () => {
        const provider = process.env.STORAGE_PROVIDER ?? "mock";
        if (provider !== "mock") {
          throw new Error(`Unsupported STORAGE_PROVIDER "${provider}". Use mock until S3/R2 is configured.`);
        }
        return new MockStorageProvider();
      }
    },
    {
      provide: QUEUE_PROVIDER,
      useFactory: () => {
        const provider = process.env.QUEUE_PROVIDER ?? "memory";
        if (provider !== "memory") {
          throw new Error(`Unsupported QUEUE_PROVIDER "${provider}". Use memory until BullMQ is configured.`);
        }
        return new InMemoryQueueProvider();
      }
    }
  ],
  exports: [MAPS_PROVIDER, VOICE_PROVIDER, AI_PROVIDER, STORAGE_PROVIDER, QUEUE_PROVIDER]
})
export class ProvidersModule {}

function requiredEnv(name: string, context: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} must be configured when ${context}.`);
  return value;
}
