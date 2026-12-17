import { LeadStatus } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { FakeAiProvider } from "./fake-ai.provider";

describe("FakeAiProvider", () => {
  it("extracts acquisition signals without mutating lead status", async () => {
    const provider = new FakeAiProvider();
    const summary = await provider.summarizeCall({
      currentLeadStatus: LeadStatus.CONTACTED,
      transcript: "Seller is motivated and wants a quick close. Asking price is $82,000. Roof needs repair."
    });

    expect(summary.summary).toContain("Seller is motivated");
    expect(summary.motivation).toMatch(/motivated/i);
    expect(summary.askingPrice).toMatch(/\$82,000/);
    expect(summary.propertyCondition).toMatch(/Roof/i);
    expect(summary.recommendedStatus).toBe(LeadStatus.INTERESTED);
  });
});
