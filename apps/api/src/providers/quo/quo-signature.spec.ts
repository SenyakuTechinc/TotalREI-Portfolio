import { describe, expect, it } from "vitest";
import { signQuoWebhookTestPayload, verifyQuoSignature } from "./quo-signature";

describe("verifyQuoSignature", () => {
  const secret = `whsec_${Buffer.from("test-secret").toString("base64")}`;
  const rawBody = JSON.stringify({ type: "call.summary.completed" });
  const webhookId = "msg_test";
  const webhookTimestamp = "1800000000";

  it("accepts a valid Quo signature", () => {
    const webhookSignature = signQuoWebhookTestPayload({ webhookId, webhookTimestamp, rawBody, secret });

    expect(
      verifyQuoSignature({
        rawBody,
        secret,
        headers: { webhookId, webhookTimestamp, webhookSignature },
        nowSeconds: Number(webhookTimestamp)
      })
    ).toBe(true);
  });

  it("rejects tampered and stale payloads", () => {
    const webhookSignature = signQuoWebhookTestPayload({ webhookId, webhookTimestamp, rawBody, secret });

    expect(
      verifyQuoSignature({
        rawBody: JSON.stringify({ type: "call.missed" }),
        secret,
        headers: { webhookId, webhookTimestamp, webhookSignature },
        nowSeconds: Number(webhookTimestamp)
      })
    ).toBe(false);

    expect(
      verifyQuoSignature({
        rawBody,
        secret,
        headers: { webhookId, webhookTimestamp, webhookSignature },
        nowSeconds: Number(webhookTimestamp) + 301
      })
    ).toBe(false);
  });
});
