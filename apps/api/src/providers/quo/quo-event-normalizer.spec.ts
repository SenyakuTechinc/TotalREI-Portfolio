import { CallStatus } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { normalizeQuoEvent } from "./quo-event-normalizer";

describe("normalizeQuoEvent", () => {
  it("maps completed Sona summary jobs into lead-ready structured fields", () => {
    const event = normalizeQuoEvent({
      type: "call.summary.completed",
      data: {
        resource: {
          callId: "AC-call",
          processingStatus: "completed",
          summary: ["Seller wants a fast close."],
          nextSteps: ["Call back tomorrow."],
          handledByAiAgent: true,
          jobs: [
            {
              name: "Seller Intake",
              result: {
                data: [
                  { name: "Seller Name", value: "Maria Santos" },
                  { name: "Property Street", value: "11805 Buckeye Rd" },
                  { name: "City", value: "Cleveland" },
                  { name: "State", value: "OH" },
                  { name: "Zip", value: "44120" },
                  { name: "Motivation", value: "Inherited property" },
                  { name: "Timeline", value: "30 days" },
                  { name: "Asking Price", value: "$85,000" }
                ]
              }
            }
          ]
        },
        context: {
          phoneNumberId: "PN123",
          conversationId: "CN123",
          participants: { workspace: ["+12165550100"], external: ["+12165550123"], resolution: "available" }
        },
        links: { quo: "https://my.quo.com/inbox/CN123" }
      }
    });

    expect(event.callId).toBe("AC-call");
    expect(event.handledByAiAgent).toBe(true);
    expect(event.leadReady).toBe(true);
    expect(event.callStatus).toBe(CallStatus.COMPLETED);
    expect(event.structuredFields).toMatchObject({
      sellerName: "Maria Santos",
      addressLine1: "11805 Buckeye Rd",
      city: "Cleveland",
      state: "OH",
      zip: "44120",
      motivation: "Inherited property"
    });
  });

  it("marks missing address fields for review instead of lead creation", () => {
    const event = normalizeQuoEvent({
      type: "call.voicemail.completed",
      data: {
        resource: {
          id: "AC-voicemail",
          callId: "AC-call",
          direction: "incoming",
          from: "+12165550123",
          to: "+12165550100",
          transcript: "Please call me about my house."
        },
        context: {
          phoneNumberId: "PN123",
          conversationId: "CN123",
          participants: { workspace: ["+12165550100"], external: ["+12165550123"], resolution: "available" }
        },
        links: { quo: null }
      }
    });

    expect(event.leadReady).toBe(false);
    expect(event.reviewReason).toContain("Missing property street");
    expect(event.transcript).toBe("Please call me about my house.");
  });
});
