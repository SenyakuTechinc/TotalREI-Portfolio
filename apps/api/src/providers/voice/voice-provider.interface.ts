import { CallStatus } from "@prisma/client";

export type StartCallInput = {
  to: string;
  from?: string;
  leadId: string;
  statusCallbackUrl?: string;
};

export type StartedCall = {
  provider: "fake" | "twilio";
  providerCallId: string;
  status: CallStatus;
  to: string;
  from?: string;
};

export interface VoiceProvider {
  startCall(input: StartCallInput): Promise<StartedCall>;
}
