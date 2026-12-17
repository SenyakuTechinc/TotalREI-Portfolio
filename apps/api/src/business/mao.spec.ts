import { describe, expect, it } from "vitest";
import { calculateMao } from "./mao";

describe("calculateMao", () => {
  it("calculates MAO using percent input", () => {
    const result = calculateMao({
      arv: 355000,
      repairEstimate: 42000,
      investorRulePercent: 70,
      assignmentFee: 12000,
      closingCosts: 6500
    });

    expect(result.investorRulePercent).toBe(0.7);
    expect(result.maxAllowableOffer).toBe(188000);
    expect(result.spread).toBe(125000);
  });
});
