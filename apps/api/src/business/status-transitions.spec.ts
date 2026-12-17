import { describe, expect, it } from "vitest";
import { LeadStatus } from "@prisma/client";
import { canTransitionLeadStatus } from "./status-transitions";

describe("lead status transitions", () => {
  it("allows forward pipeline movement", () => {
    expect(canTransitionLeadStatus(LeadStatus.NEW, LeadStatus.SKIP_TRACED)).toBe(true);
    expect(canTransitionLeadStatus(LeadStatus.CONTRACT_SENT, LeadStatus.UNDER_CONTRACT)).toBe(true);
  });

  it("blocks skipping straight to closed", () => {
    expect(canTransitionLeadStatus(LeadStatus.NEW, LeadStatus.CLOSED)).toBe(false);
  });
});
