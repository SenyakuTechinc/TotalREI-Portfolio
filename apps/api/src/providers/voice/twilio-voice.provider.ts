import { ServiceUnavailableException } from "@nestjs/common";
import { CallStatus } from "@prisma/client";
import { StartCallInput, VoiceProvider } from "./voice-provider.interface";

type TwilioCallResponse = {
  sid: string;
  status?: string;
  to: string;
  from?: string;
  message?: string;
};

export class TwilioVoiceProvider implements VoiceProvider {
  constructor(
    private readonly accountSid: string,
    private readonly authToken: string,
    private readonly defaultFrom: string,
    private readonly twimlUrl: string
  ) {}

  async startCall(input: StartCallInput) {
    const from = input.from ?? this.defaultFrom;
    const url = `https://api.twilio.com/2010-04-01/Accounts/${this.accountSid}/Calls.json`;
    const body = new URLSearchParams({
      To: input.to,
      From: from,
      Url: this.twimlUrl,
      Record: "true",
      StatusCallbackEvent: "initiated ringing answered completed"
    });
    if (input.statusCallbackUrl) body.set("StatusCallback", input.statusCallbackUrl);

    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${this.accountSid}:${this.authToken}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body
    });
    const result = (await response.json().catch(() => ({}))) as TwilioCallResponse;
    if (!response.ok) {
      throw new ServiceUnavailableException(result.message ?? `Twilio call failed with ${response.status}.`);
    }

    return {
      provider: "twilio" as const,
      providerCallId: result.sid,
      status: mapTwilioCallStatus(result.status),
      to: result.to,
      from: result.from ?? from
    };
  }
}

export function mapTwilioCallStatus(status?: string) {
  switch ((status ?? "").toLowerCase()) {
    case "queued":
    case "initiated":
      return CallStatus.QUEUED;
    case "ringing":
      return CallStatus.RINGING;
    case "in-progress":
      return CallStatus.IN_PROGRESS;
    case "completed":
      return CallStatus.COMPLETED;
    case "busy":
      return CallStatus.BUSY;
    case "no-answer":
      return CallStatus.NO_ANSWER;
    case "canceled":
    case "cancelled":
      return CallStatus.CANCELED;
    case "failed":
      return CallStatus.FAILED;
    default:
      return CallStatus.QUEUED;
  }
}
