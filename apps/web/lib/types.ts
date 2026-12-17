export type LeadStatus =
  | "NEW"
  | "SKIP_TRACED"
  | "CONTACTED"
  | "INTERESTED"
  | "APPOINTMENT_SET"
  | "OFFER_MADE"
  | "CONTRACT_SENT"
  | "UNDER_CONTRACT"
  | "CLOSED"
  | "DEAD";

export type LeadQualification = "COLD" | "WARM" | "HOT" | "HIGH_POTENTIAL";
export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export type User = {
  id: string;
  name: string;
  email: string;
  role: string;
};

export type Property = {
  id: string;
  addressLine1: string;
  city: string;
  state: string;
  zip: string;
  formattedAddress?: string | null;
  county?: string | null;
  parcelNumber?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  propertyType?: string | null;
  beds?: number | null;
  baths?: number | string | null;
  squareFeet?: number | null;
  lotSize?: number | null;
  estimatedValue?: number | string | null;
  lastSalePrice?: number | string | null;
  lastSaleDate?: string | null;
  yearBuilt?: number | null;
  leads?: Lead[];
  valuationSnapshots?: Array<{ estimatedValue?: number | string | null; arv?: number | string | null; effectiveAt: string }>;
  mortgages?: Array<{ estimatedBalance?: number | string | null; loanAmount?: number | string | null; lenderName?: string | null }>;
  mediaAssets?: MediaAsset[];
  deals?: Deal[];
};

export type Contact = {
  id: string;
  type: "PHONE" | "EMAIL" | "MAILING_ADDRESS";
  value: string;
  label?: string | null;
  isPrimary?: boolean;
  isDoNotCall?: boolean;
};

export type Owner = {
  id: string;
  fullName: string;
  mailingAddress?: string | null;
  isAbsenteeOwner?: boolean;
  contacts?: Contact[];
};

export type LeadScore = {
  id: string;
  totalScore: number;
  classification: LeadQualification;
  motivationScore?: number | null;
  equityScore?: number | null;
  distressScore?: number | null;
  contactabilityScore?: number | null;
  dealPotentialScore?: number | null;
};

export type FollowUpTask = {
  id: string;
  leadId?: string;
  title: string;
  dueDate: string;
  status: "OPEN" | "COMPLETED" | "CANCELLED";
  priority: TaskPriority;
  assignedUser?: User | null;
  lead?: Lead;
};

export type LeadActivity = {
  id: string;
  title: string;
  description?: string | null;
  type: string;
  createdAt: string;
  user?: User | null;
  lead?: Lead;
};

export type MaoCalculation = {
  id: string;
  arv: number | string;
  repairEstimate: number | string;
  maxAllowableOffer: number | string;
  spread?: number | string | null;
  createdAt: string;
};

export type ComparableProperty = {
  id: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  salePrice?: number | string | null;
  pricePerSqft?: number | string | null;
  distanceMiles?: number | string | null;
};

export type CallRecord = {
  id: string;
  status: string;
  direction: string;
  contactId?: string | null;
  disposition?: string | null;
  durationSeconds?: number | null;
  recordingUrl?: string | null;
  transcript?: string | null;
  aiSummary?: string | null;
  aiExtractedFields?: Record<string, unknown> | null;
  createdAt: string;
};

export type ContractDraft = {
  id: string;
  status: string;
  purchasePrice?: number | string | null;
  sellerName?: string | null;
  propertyAddress?: string | null;
  createdAt: string;
  template?: { name: string; type: string } | null;
};

export type DiscoveryCard = {
  propertyId: string;
  leadId?: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  coordinates?: { latitude: number; longitude: number } | null;
  badges: string[];
  financials: {
    estimatedValue?: number | string | null;
    mortgageBalance?: number | string | null;
    equity?: number | string | null;
    lastSalePrice?: number | string | null;
    lastSaleDate?: string | null;
  };
  property: {
    beds?: number | null;
    baths?: number | string | null;
    squareFeet?: number | null;
    lotSize?: number | null;
    yearBuilt?: number | null;
    propertyType?: string | null;
  };
  owner: {
    id?: string;
    name?: string;
    isAbsenteeOwner?: boolean;
  };
  lead: {
    status?: string;
    qualification?: string;
    assignedUserName?: string | null;
  };
  provider: {
    source: string;
    cached: boolean;
  };
};

export type DiscoveryResult = {
  data: DiscoveryCard[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  facets: Record<string, number>;
  clusters: Array<{ latitude: number; longitude: number; count: number }>;
  provider: {
    name: string;
    cacheKey?: string;
    cached: boolean;
  };
};

export type DealAnalysis = {
  id: string;
  arv?: number | string | null;
  mao?: number | string | null;
  repairEstimate?: number | string | null;
  equity?: number | string | null;
  mortgageBalance?: number | string | null;
  offerLow?: number | string | null;
  offerHigh?: number | string | null;
  exitStrategy?: string | null;
  confidenceScore?: number | null;
  createdAt: string;
};

export type Offer = {
  id: string;
  amount: number | string;
  status: string;
  sellerName?: string | null;
  buyerName?: string | null;
  createdAt: string;
};

export type Deal = {
  id: string;
  title: string;
  status: string;
  stage: string;
  exitStrategy?: string | null;
  property?: Property;
  lead?: Lead | null;
  analyses?: DealAnalysis[];
  offers?: Offer[];
  updatedAt: string;
};

export type MediaAsset = {
  id: string;
  kind: string;
  fileName: string;
  contentType?: string | null;
  storageKey: string;
  caption?: string | null;
  createdAt: string;
  analysisResults?: Array<{
    conditionScore?: number | null;
    repairEstimate?: number | string | null;
    summary?: string | null;
  }>;
};

export type Buyer = {
  id: string;
  name: string;
  companyName?: string | null;
  email?: string | null;
  phone?: string | null;
  markets: string[];
  isActive: boolean;
  notes?: string | null;
};

export type DispositionCampaign = {
  id: string;
  name: string;
  status: string;
  subject?: string | null;
  deal?: Deal | null;
  buyerList?: { id: string; name: string } | null;
  investorPackets?: Array<{ id: string; title: string; status: string; publicSlug: string }>;
  events?: Array<{ id: string; eventType: string; occurredAt: string }>;
};

export type Lead = {
  id: string;
  source?: string | null;
  status: LeadStatus;
  qualification: LeadQualification;
  priority: TaskPriority;
  estimatedValue?: number | string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  property: Property;
  owner: Owner;
  assignedUser?: User | null;
  scores?: LeadScore[];
  followUpTasks?: FollowUpTask[];
  activities?: LeadActivity[];
  maoCalculations?: MaoCalculation[];
  comparableProperties?: ComparableProperty[];
  calls?: CallRecord[];
  contractDrafts?: ContractDraft[];
  _count?: {
    activities: number;
    calls: number;
    followUpTasks: number;
  };
};

export type Overview = {
  totalLeads: number;
  hotLeads: number;
  followUpsDue: number;
  callsThisWeek: number;
  offersPending: number;
  pipelineValue: number;
};
