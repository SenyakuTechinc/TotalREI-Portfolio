import { LeadQualification, Prisma } from "@prisma/client";

export type LeadScoreInput = {
  motivationScore?: number;
  equityScore?: number;
  distressScore?: number;
  contactabilityScore?: number;
  dealPotentialScore?: number;
  contactCount?: number;
  callCount?: number;
  isAbsenteeOwner?: boolean;
  hasEstimatedValue?: boolean;
  notes?: string | null;
};

export type LeadScoreResult = {
  motivationScore: number;
  equityScore: number;
  distressScore: number;
  contactabilityScore: number;
  dealPotentialScore: number;
  totalScore: number;
  classification: LeadQualification;
  reasons: Prisma.InputJsonObject;
};

export function calculateLeadScore(input: LeadScoreInput): LeadScoreResult {
  const motivationScore =
    input.motivationScore ?? (input.isAbsenteeOwner ? 70 : input.callCount && input.callCount > 0 ? 62 : 42);
  const equityScore = input.equityScore ?? (input.hasEstimatedValue ? 75 : 65);
  const distressScore =
    input.distressScore ?? (input.notes?.toLowerCase().includes("repair") ? 70 : 50);
  const contactabilityScore =
    input.contactabilityScore ??
    (input.contactCount && input.contactCount > 1 ? 85 : input.contactCount === 1 ? 65 : 25);
  const dealPotentialScore =
    input.dealPotentialScore ??
    Math.round((motivationScore + equityScore + distressScore + contactabilityScore) / 4);

  const totalScore = clampScore(
    Math.round(
      motivationScore * 0.25 +
        equityScore * 0.25 +
        distressScore * 0.2 +
        contactabilityScore * 0.15 +
        dealPotentialScore * 0.15
    )
  );

  return {
    motivationScore: clampScore(motivationScore),
    equityScore: clampScore(equityScore),
    distressScore: clampScore(distressScore),
    contactabilityScore: clampScore(contactabilityScore),
    dealPotentialScore: clampScore(dealPotentialScore),
    totalScore,
    classification: classifyLeadScore(totalScore),
    reasons: {
      source: "rules",
      contactCount: input.contactCount ?? 0,
      callCount: input.callCount ?? 0,
      absenteeOwner: Boolean(input.isAbsenteeOwner),
      estimatedValueKnown: Boolean(input.hasEstimatedValue)
    }
  };
}

export function classifyLeadScore(totalScore: number): LeadQualification {
  if (totalScore >= 85) return LeadQualification.HOT;
  if (totalScore >= 70) return LeadQualification.HIGH_POTENTIAL;
  if (totalScore >= 55) return LeadQualification.WARM;
  return LeadQualification.COLD;
}

function clampScore(value: number) {
  return Math.max(0, Math.min(100, value));
}
