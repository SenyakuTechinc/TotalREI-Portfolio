import { Body, Controller, Headers, HttpCode, Post, Req } from "@nestjs/common";
import { Request } from "express";
import { QuoWebhookPayload } from "../providers/quo/quo-event-normalizer";
import { QuoIntakeService } from "./quo-intake.service";

type RawBodyRequest = Request & { rawBody?: Buffer };

@Controller("webhooks/quo")
export class QuoWebhookController {
  constructor(private readonly quoIntakeService: QuoIntakeService) {}

  @Post()
  @HttpCode(204)
  async handleWebhook(
    @Req() request: RawBodyRequest,
    @Headers() headers: Record<string, string | string[] | undefined>,
    @Body() body: QuoWebhookPayload
  ) {
    await this.quoIntakeService.handleWebhook({
      rawBody: request.rawBody,
      headers,
      payload: body
    });
  }
}
