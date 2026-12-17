import { ServiceUnavailableException } from "@nestjs/common";

export type QuoSendSmsInput = {
  from: string;
  to: string;
  content: string;
  userId?: string;
};

export type QuoWebhookSyncInput = {
  url: string;
  events: string[];
  label: string;
  resourceIds?: string[];
  status?: "enabled" | "disabled";
};

export type QuoWebhookSyncResult = {
  id?: string;
  key?: string;
  raw: unknown;
};

export class QuoApiClient {
  constructor(
    private readonly apiKey: string,
    private readonly baseUrl = "https://api.quo.com",
    private readonly webhookApiVersion = "2026-03-30"
  ) {}

  async sendSms(input: QuoSendSmsInput) {
    const body = {
      content: input.content.slice(0, 1600),
      from: input.from,
      to: [input.to],
      userId: input.userId,
      setInboxStatus: "done"
    };

    return this.request<{ id?: string; data?: { id?: string } }>("/v1/messages", {
      method: "POST",
      body
    });
  }

  async createWebhook(input: QuoWebhookSyncInput): Promise<QuoWebhookSyncResult> {
    const raw = await this.request<Record<string, unknown>>("/webhooks", {
      method: "POST",
      beta: true,
      body: {
        url: input.url,
        events: input.events,
        resourceIds: input.resourceIds?.length ? input.resourceIds : ["*"],
        label: input.label,
        status: input.status ?? "enabled"
      }
    });

    const data = isObject(raw.data) ? raw.data : raw;
    return {
      id: stringValue(data.id),
      key: stringValue(data.key),
      raw
    };
  }

  async listWebhooks() {
    return this.request<{ data?: Array<Record<string, unknown>> }>("/webhooks", {
      method: "GET",
      beta: true
    });
  }

  async updateWebhook(id: string, input: QuoWebhookSyncInput): Promise<QuoWebhookSyncResult> {
    const raw = await this.request<Record<string, unknown>>(`/webhooks/${id}`, {
      method: "PATCH",
      beta: true,
      body: {
        url: input.url,
        events: input.events,
        resourceIds: input.resourceIds?.length ? input.resourceIds : ["*"],
        label: input.label,
        status: input.status ?? "enabled"
      }
    });

    const data = isObject(raw.data) ? raw.data : raw;
    return {
      id: stringValue(data.id),
      key: stringValue(data.key),
      raw
    };
  }

  private async request<T>(path: string, options: { method: string; body?: unknown; beta?: boolean }): Promise<T> {
    const response = await fetch(`${this.baseUrl.replace(/\/$/, "")}${path}`, {
      method: options.method,
      headers: {
        Authorization: this.apiKey,
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.beta ? { "x-quo-api-version": this.webhookApiVersion } : {})
      },
      body: options.body ? JSON.stringify(options.body) : undefined
    });

    const body = (await response.json().catch(() => ({}))) as T & { message?: string; error?: string };
    if (!response.ok) {
      throw new ServiceUnavailableException(body.message ?? body.error ?? `Quo request failed with ${response.status}.`);
    }
    return body;
  }
}

function stringValue(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
