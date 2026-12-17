import { Injectable } from "@nestjs/common";
import { CallStatus } from "@prisma/client";
import { StartCallInput, VoiceProvider } from "./voice-provider.interface";

@Injectable()
export class FakeVoiceProvider implements VoiceProvider {
  async startCall(input: StartCallInput) {
    return {
      provider: "fake" as const,
      providerCallId: `fake-call-${input.leadId}-${Date.now()}`,
      status: CallStatus.QUEUED,
      to: input.to,
      from: input.from
    };
  }
}
