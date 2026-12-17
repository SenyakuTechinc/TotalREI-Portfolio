import { LeadStatus } from "@prisma/client";

export type AiCallSummaryInput = {
  notes?: string | null;
  transcript?: string | null;
  currentLeadStatus?: LeadStatus;
};

export type AiCallSummary = {
  summary: string;
  motivation?: string | null;
  timeline?: string | null;
  askingPrice?: string | null;
  propertyCondition?: string | null;
  recommendedStatus?: LeadStatus | null;
  confidence: number;
};

export interface AiProvider {
  summarizeCall(input: AiCallSummaryInput): Promise<AiCallSummary>;
}
