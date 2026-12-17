export type DiscoverySearchRequest = {
  organizationId: string;
  location?: string;
  viewport?: Record<string, unknown>;
  polygon?: Array<{ latitude: number; longitude: number }>;
  filters?: Record<string, unknown>;
  sort?: string;
  page?: number;
  limit?: number;
};

export type DiscoveryPropertyCard = {
  propertyId: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  latitude?: number;
  longitude?: number;
  badges: string[];
  estimatedValue?: number;
  equity?: number;
  mortgageBalance?: number;
  ownerName?: string;
  leadId?: string;
  leadStatus?: string;
  source: string;
};

export type DiscoverySearchResult = {
  provider: string;
  cards: DiscoveryPropertyCard[];
  total: number;
  facets: Record<string, number>;
  clusters: Array<{ latitude: number; longitude: number; count: number }>;
  cached: boolean;
};

export interface PropertyDiscoveryProvider {
  search(input: DiscoverySearchRequest): Promise<DiscoverySearchResult>;
}
