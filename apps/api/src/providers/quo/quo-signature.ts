import { createHmac, timingSafeEqual } from "node:crypto";

export type QuoSignatureHeaders = {
  webhookId?: string | string[];
  webhookTimestamp?: string | string[];
  webhookSignature?: string | string[];
};

export type QuoSignatureVerificationInput = {
  rawBody: Buffer | string;
  secret: string;
  headers: QuoSignatureHeaders;
  toleranceSeconds?: number;
  nowSeconds?: number;
};

export function verifyQuoSignature(input: QuoSignatureVerificationInput) {
  const webhookId = firstHeader(input.headers.webhookId);
  const webhookTimestamp = firstHeader(input.headers.webhookTimestamp);
  const webhookSignature = firstHeader(input.headers.webhookSignature);

  if (!webhookId || !webhookTimestamp || !webhookSignature) return false;

  const timestamp = Number(webhookTimestamp);
  const toleranceSeconds = input.toleranceSeconds ?? 5 * 60;
  const nowSeconds = input.nowSeconds ?? Math.floor(Date.now() / 1000);
  if (!Number.isFinite(timestamp) || Math.abs(nowSeconds - timestamp) > toleranceSeconds) return false;

  const rawBody = Buffer.isBuffer(input.rawBody) ? input.rawBody.toString("utf-8") : input.rawBody;
  const secretBase64 = input.secret.startsWith("whsec_") ? input.secret.slice("whsec_".length) : input.secret;
  const secretBytes = Buffer.from(secretBase64, "base64");
  const signedContent = `${webhookId}.${webhookTimestamp}.${rawBody}`;
  const expectedSignature = createHmac("sha256", secretBytes).update(signedContent).digest("base64");

  return signaturesFromHeader(webhookSignature).some((signature) => safeEqual(signature, expectedSignature));
}

export function signQuoWebhookTestPayload(input: {
  webhookId: string;
  webhookTimestamp: string;
  rawBody: string;
  secret: string;
}) {
  const secretBase64 = input.secret.startsWith("whsec_") ? input.secret.slice("whsec_".length) : input.secret;
  const secretBytes = Buffer.from(secretBase64, "base64");
  const signedContent = `${input.webhookId}.${input.webhookTimestamp}.${input.rawBody}`;
  return `v1,${createHmac("sha256", secretBytes).update(signedContent).digest("base64")}`;
}

function signaturesFromHeader(value: string) {
  return value
    .split(" ")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [version, signature] = entry.split(",");
      return version === "v1" ? signature : undefined;
    })
    .filter((signature): signature is string => Boolean(signature));
}

function safeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

function firstHeader(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}
