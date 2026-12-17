export type PropertyResearchResult = {
  propertyId: string;
  characteristics?: Record<string, unknown>;
  taxRecords?: Record<string, unknown>[];
  mortgages?: Record<string, unknown>[];
  liens?: Record<string, unknown>[];
  transfers?: Record<string, unknown>[];
  valuations?: Record<string, unknown>[];
  comps?: Record<string, unknown>[];
  provider: string;
  fetchedAt: string;
};

export interface PropertyResearchProvider {
  researchByPropertyId(input: { organizationId: string; propertyId: string }): Promise<PropertyResearchResult>;
}
