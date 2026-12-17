export type SkipTraceResult = {
  ownerId: string;
  contacts: Array<{
    type: "PHONE" | "EMAIL" | "MAILING_ADDRESS";
    value: string;
    confidenceScore?: number;
    source?: string;
  }>;
  provider: string;
};

export interface SkipTraceProvider {
  skipTraceOwner(input: { organizationId: string; ownerId: string }): Promise<SkipTraceResult>;
}
