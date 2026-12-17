import { Inject, Injectable } from "@nestjs/common";
import { NotificationChannel, NotificationStatus } from "@prisma/client";
import nodemailer from "nodemailer";
import { PrismaService } from "../../prisma/prisma.service";
import { QuoApiClient } from "../quo/quo-api.client";
import { QUO_API_CLIENT } from "../quo/quo-tokens";

export type IntakeAlertInput = {
  organizationId: string;
  voiceIntakeId: string;
  leadId?: string | null;
  businessPhone?: string | null;
  callerPhone?: string | null;
  sellerName?: string | null;
  propertyAddress?: string | null;
  motivation?: string | null;
  timeline?: string | null;
  askingPrice?: string | null;
  assignedRepName?: string | null;
  leadUrl?: string | null;
  quoLink?: string | null;
  reviewReason?: string | null;
  eventType: string;
};

@Injectable()
export class NotificationService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(QUO_API_CLIENT) private readonly quoApiClient: QuoApiClient | null
  ) {}

  async sendIntakeAlerts(input: IntakeAlertInput) {
    const body = this.buildAlertBody(input);
    const subject = `TotalREI ${input.leadId ? "new AI lead" : "AI intake review"}: ${input.callerPhone ?? "unknown caller"}`;

    await Promise.all([
      this.sendSmsAlert(input, body),
      ...this.alertEmails().map((recipient) => this.sendEmailAlert(input, recipient, subject, body))
    ]);
  }

  buildAlertBody(input: IntakeAlertInput) {
    return [
      input.leadId ? "New TotalREI AI intake lead" : "TotalREI AI intake needs review",
      `Event: ${input.eventType}`,
      `Caller: ${input.callerPhone ?? "unknown"}`,
      `Seller: ${input.sellerName ?? "unknown"}`,
      `Property: ${input.propertyAddress ?? "missing"}`,
      `Motivation: ${input.motivation ?? "not captured"}`,
      `Timeline: ${input.timeline ?? "not captured"}`,
      `Asking price: ${input.askingPrice ?? "not captured"}`,
      `Assigned rep: ${input.assignedRepName ?? "unassigned"}`,
      input.reviewReason ? `Review: ${input.reviewReason}` : undefined,
      input.leadUrl ? `CRM: ${input.leadUrl}` : undefined,
      input.quoLink ? `Quo: ${input.quoLink}` : undefined
    ]
      .filter(Boolean)
      .join("\n");
  }

  private async sendSmsAlert(input: IntakeAlertInput, body: string) {
    const recipient = process.env.AI_INTAKE_ALERT_PHONE;
    const from = process.env.QUO_ALERT_FROM ?? input.businessPhone ?? process.env.QUO_PHONE_NUMBER_ID ?? process.env.QUO_PHONE_NUMBER;
    if (!recipient) return;

    const delivery = await this.createDelivery({
      organizationId: input.organizationId,
      voiceIntakeId: input.voiceIntakeId,
      leadId: input.leadId,
      provider: "quo",
      channel: NotificationChannel.SMS,
      recipient,
      body
    });

    try {
      if (!this.quoApiClient || !from) throw new Error("Quo SMS is not configured.");
      const response = await this.quoApiClient.sendSms({ from, to: recipient, content: body });
      await this.markSent(delivery.id, response.id ?? response.data?.id);
    } catch (error) {
      await this.markFailed(delivery.id, error);
    }
  }

  private async sendEmailAlert(input: IntakeAlertInput, recipient: string, subject: string, body: string) {
    const delivery = await this.createDelivery({
      organizationId: input.organizationId,
      voiceIntakeId: input.voiceIntakeId,
      leadId: input.leadId,
      provider: "smtp",
      channel: NotificationChannel.EMAIL,
      recipient,
      subject,
      body
    });

    try {
      const transport = this.smtpTransport();
      if (!transport) throw new Error("SMTP is not configured.");
      await transport.sendMail({
        from: process.env.SMTP_FROM,
        to: recipient,
        subject,
        text: body
      });
      await this.markSent(delivery.id);
    } catch (error) {
      await this.markFailed(delivery.id, error);
    }
  }

  private createDelivery(data: {
    organizationId: string;
    voiceIntakeId: string;
    leadId?: string | null;
    provider: string;
    channel: NotificationChannel;
    recipient: string;
    subject?: string;
    body: string;
  }) {
    return this.prisma.notificationDelivery.create({
      data: {
        organizationId: data.organizationId,
        voiceIntakeId: data.voiceIntakeId,
        leadId: data.leadId,
        provider: data.provider,
        channel: data.channel,
        recipient: data.recipient,
        subject: data.subject,
        body: data.body,
        status: NotificationStatus.PENDING
      }
    });
  }

  private markSent(id: string, providerMessageId?: string) {
    return this.prisma.notificationDelivery.update({
      where: { id },
      data: {
        status: NotificationStatus.SENT,
        providerMessageId,
        sentAt: new Date()
      }
    });
  }

  private markFailed(id: string, error: unknown) {
    return this.prisma.notificationDelivery.update({
      where: { id },
      data: {
        status: NotificationStatus.FAILED,
        error: error instanceof Error ? error.message : String(error)
      }
    });
  }

  private smtpTransport() {
    if (!process.env.SMTP_HOST || !process.env.SMTP_FROM) return null;
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: process.env.SMTP_SECURE === "true",
      auth:
        process.env.SMTP_USER && process.env.SMTP_PASS
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
          : undefined
    });
  }

  private alertEmails() {
    return (process.env.AI_INTAKE_ALERT_EMAILS ?? "")
      .split(",")
      .map((email) => email.trim())
      .filter(Boolean);
  }
}
