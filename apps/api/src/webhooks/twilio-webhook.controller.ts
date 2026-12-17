import { Body, Controller, Headers, HttpCode, Post, Req, UnauthorizedException } from "@nestjs/common";
import { Request } from "express";
import { LeadsService } from "../leads/leads.service";
import { validateTwilioSignature } from "../providers/voice/twilio-signature";
import { mapTwilioCallStatus } from "../providers/voice/twilio-voice.provider";

@Controller("webhooks/twilio")
export class TwilioWebhookController {
  constructor(private readonly leadsService: LeadsService) {}

  @Post("calls")
  @HttpCode(204)
  async callStatus(
    @Req() request: Request,
    @Headers("x-twilio-signature") signature: string | undefined,
    @Body() body: Record<string, string | string[] | undefined>
  ) {
    const params = this.paramsAsStrings(body);
    this.assertValidSignature(request, params, signature);

    const providerCallId = params.CallSid;
    if (!providerCallId) throw new UnauthorizedException("Twilio call SID is missing.");

    await this.leadsService.syncCallStatusFromProvider({
      providerCallId,
      status: mapTwilioCallStatus(params.CallStatus),
      durationSeconds: params.CallDuration ? Number(params.CallDuration) : undefined,
      recordingUrl: params.RecordingUrl,
      source: "twilio_webhook"
    });
  }

  private assertValidSignature(request: Request, params: Record<string, string>, signature?: string) {
    const authToken = process.env.TWILIO_WEBHOOK_AUTH_TOKEN || process.env.TWILIO_AUTH_TOKEN;
    if (!authToken) throw new UnauthorizedException("Twilio webhook auth token is not configured.");
    if (!signature) throw new UnauthorizedException("Twilio signature is missing.");

    const url = process.env.TWILIO_WEBHOOK_PUBLIC_URL ?? this.requestUrl(request);
    if (!validateTwilioSignature({ authToken, url, params, signature })) {
      throw new UnauthorizedException("Twilio signature is invalid.");
    }
  }

  private requestUrl(request: Request) {
    const forwardedProto = request.headers["x-forwarded-proto"];
    const forwardedHost = request.headers["x-forwarded-host"];
    const proto = Array.isArray(forwardedProto) ? forwardedProto[0] : forwardedProto || request.protocol;
    const host = Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost || request.get("host");
    return `${proto}://${host}${request.originalUrl}`;
  }

  private paramsAsStrings(body: Record<string, string | string[] | undefined>) {
    return Object.fromEntries(
      Object.entries(body).map(([key, value]) => [key, Array.isArray(value) ? value[0] ?? "" : value ?? ""])
    );
  }
}
