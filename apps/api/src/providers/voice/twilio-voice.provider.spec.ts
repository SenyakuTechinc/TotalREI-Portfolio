import { CallStatus } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { mapTwilioCallStatus } from "./twilio-voice.provider";

describe("mapTwilioCallStatus", () => {
  it("maps Twilio statuses to internal statuses", () => {
    expect(mapTwilioCallStatus("in-progress")).toBe(CallStatus.IN_PROGRESS);
    expect(mapTwilioCallStatus("completed")).toBe(CallStatus.COMPLETED);
    expect(mapTwilioCallStatus("no-answer")).toBe(CallStatus.NO_ANSWER);
    expect(mapTwilioCallStatus("initiated")).toBe(CallStatus.QUEUED);
  });
});
