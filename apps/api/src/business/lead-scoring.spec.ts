import { describe, expect, it } from "vitest";
import { LeadQualification } from "@prisma/client";
import { calculateLeadScore } from "./lead-scoring";

describe("calculateLeadScore", () => {
  it("classifies strong motivated leads as hot", () => {
    const score = calculateLeadScore({
      motivationScore: 95,
      equityScore: 90,
      distressScore: 85,
      contactabilityScore: 90,
      dealPotentialScore: 92
    });

    expect(score.totalScore).toBeGreaterThanOrEqual(90);
    expect(score.classification).toBe(LeadQualification.HOT);
  });

  it("uses contact count and repair notes as scoring inputs", () => {
    const score = calculateLeadScore({
      contactCount: 2,
      isAbsenteeOwner: true,
      hasEstimatedValue: true,
      notes: "Needs roof repair and seller wants fast close"
    });

    expect(score.contactabilityScore).toBe(85);
    expect(score.distressScore).toBe(70);
    expect(score.classification).toBe(LeadQualification.HIGH_POTENTIAL);
  });
});
