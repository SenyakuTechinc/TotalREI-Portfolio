import { sampleLeads, sampleOverview } from "./sample-data";
import { apiHeaders, apiUrl, useSampleData } from "./api-client";
import {
  Buyer,
  Deal,
  DiscoveryResult,
  DispositionCampaign,
  FollowUpTask,
  Lead,
  LeadActivity,
  Overview,
  Property
} from "./types";

type Envelope<T> = {
  data: T;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

async function request<T>(path: string, fallback: T): Promise<T> {
  try {
    const response = await fetch(`${apiUrl}${path}`, {
      cache: "no-store",
      headers: apiHeaders()
    });
    if (!response.ok) return fallback;
    const body = (await response.json()) as Envelope<T>;
    return body.data;
  } catch {
    return fallback;
  }
}

export async function getOverview(): Promise<Overview> {
  return request<Overview>(
    "/analytics/overview",
    useSampleData() ? sampleOverview : { totalLeads: 0, hotLeads: 0, followUpsDue: 0, callsThisWeek: 0, offersPending: 0, pipelineValue: 0 }
  );
}

export async function getPipeline() {
  return request(
    "/analytics/pipeline",
    useSampleData() ? Object.entries(groupBy(sampleLeads, (lead) => lead.status)).map(([status, leads]) => ({
      status,
      count: leads.length,
      estimatedValue: leads.reduce((sum, lead) => sum + Number(lead.estimatedValue ?? 0), 0)
    })) : []
  );
}

export async function getSources() {
  return request(
    "/analytics/sources",
    useSampleData() ? Object.entries(groupBy(sampleLeads, (lead) => lead.source ?? "unknown")).map(([source, leads]) => ({
      source,
      count: leads.length,
      averageValue: leads.reduce((sum, lead) => sum + Number(lead.estimatedValue ?? 0), 0) / leads.length
    })) : []
  );
}

export async function getReps() {
  return request(
    "/analytics/reps",
    useSampleData() ? Object.entries(groupBy(sampleLeads, (lead) => lead.assignedUser?.name ?? "Unassigned")).map(([name, leads]) => ({
      name,
      count: leads.length,
      estimatedValue: leads.reduce((sum, lead) => sum + Number(lead.estimatedValue ?? 0), 0)
    })) : []
  );
}

export async function getGeography() {
  return request(
    "/analytics/geography",
    useSampleData() ? Object.entries(groupBy(sampleLeads, (lead) => `${lead.property.city}|${lead.property.state}|${lead.property.zip}`)).map(
      ([key, leads]) => {
        const [city, state, zip] = key.split("|");
        return {
          city,
          state,
          zip,
          count: leads.length,
          hot: leads.filter((lead) => ["HOT", "HIGH_POTENTIAL"].includes(lead.qualification)).length,
          value: leads.reduce((sum, lead) => sum + Number(lead.estimatedValue ?? 0), 0)
        };
      }
    ) : []
  );
}

export async function getDealMetrics() {
  return request("/analytics/deals", {
    count: useSampleData() ? sampleLeads.filter((lead) => lead.maoCalculations?.length).length : 0,
    averageOffer: useSampleData() ? 181500 : 0,
    latest: useSampleData() ? sampleLeads.flatMap((lead) =>
      (lead.maoCalculations ?? []).map((mao) => ({
        id: mao.id,
        leadId: lead.id,
        ownerName: lead.owner.fullName,
        propertyAddress: `${lead.property.addressLine1}, ${lead.property.city}`,
        maxAllowableOffer: Number(mao.maxAllowableOffer),
        spread: Number(mao.spread ?? 0),
        createdAt: mao.createdAt
      }))
    ) : []
  });
}

export async function getLeads(): Promise<Lead[]> {
  try {
    const response = await fetch(`${apiUrl}/leads?limit=50`, {
      cache: "no-store",
      headers: apiHeaders()
    });
    if (!response.ok) return useSampleData() ? sampleLeads : [];
    const body = (await response.json()) as Envelope<Lead[]>;
    return body.data;
  } catch {
    return useSampleData() ? sampleLeads : [];
  }
}

export async function getDiscovery(location = "Cleveland"): Promise<DiscoveryResult> {
  const fallback: DiscoveryResult = useSampleData() ? sampleDiscoveryResult(location) : {
    data: [], pagination: { page: 1, limit: 25, total: 0, totalPages: 0 },
    facets: {}, clusters: [], provider: { name: "unavailable", cached: false }
  };
  try {
    const response = await fetch(`${apiUrl}/leads/discovery/search`, {
      method: "POST",
      cache: "no-store",
      headers: apiHeaders({ "content-type": "application/json" }),
      body: JSON.stringify({
        location,
        filters: {},
        sort: "equity_desc",
        limit: 25
      })
    });
    if (!response.ok) return fallback;
    return (await response.json()) as DiscoveryResult;
  } catch {
    return fallback;
  }
}

export async function getProperties(): Promise<Property[]> {
  return request<Property[]>("/properties", useSampleData() ? sampleLeads.map((lead) => ({ ...lead.property, leads: [lead] })) : []);
}

export async function getProperty(id: string): Promise<Property | null> {
  return request<Property | null>(
    `/properties/${id}`,
    useSampleData()
      ? sampleLeads.map((lead) => ({ ...lead.property, leads: [lead] })).find((property) => property.id === id) ?? null
      : null
  );
}

export async function getDeals(): Promise<Deal[]> {
  return request<Deal[]>(
    "/deals",
    useSampleData()
      ? sampleLeads
          .filter((lead) => lead.maoCalculations?.length)
          .map((lead) => ({
            id: `deal-${lead.id}`,
            title: lead.property.addressLine1,
            status: "OFFER_READY",
            stage: "analysis",
            exitStrategy: "Wholesale",
            property: lead.property,
            lead,
            analyses: lead.maoCalculations?.map((mao) => ({
              id: `analysis-${mao.id}`,
              arv: mao.arv,
              mao: mao.maxAllowableOffer,
              repairEstimate: mao.repairEstimate,
              offerLow: Number(mao.maxAllowableOffer) * 0.94,
              offerHigh: mao.maxAllowableOffer,
              createdAt: mao.createdAt
            })),
            offers: [],
            updatedAt: lead.updatedAt
          }))
      : []
  );
}

export async function getBuyers(): Promise<Buyer[]> {
  return request<Buyer[]>(
    "/buyers",
    useSampleData()
      ? [
          {
            id: "buyer-1",
            name: "North Coast Capital",
            companyName: "North Coast Capital",
            email: "deals@northcoast.example",
            phone: "+12165550177",
            markets: ["Cleveland", "South Euclid", "Lakewood"],
            isActive: true,
            notes: "Buys light rehab single-family rentals."
          },
          {
            id: "buyer-2",
            name: "Bridgeview Homes",
            companyName: "Bridgeview Homes",
            email: "acq@bridgeview.example",
            phone: "+12165550188",
            markets: ["Cuyahoga County"],
            isActive: true,
            notes: "Prefers packets with repair photos and rent support."
          }
        ]
      : []
  );
}

export async function getDispositionCampaigns(): Promise<DispositionCampaign[]> {
  return request<DispositionCampaign[]>("/disposition/campaigns", []);
}

export async function getLead(id: string): Promise<Lead | null> {
  return request<Lead | null>(`/leads/${id}`, useSampleData() ? sampleLeads.find((lead) => lead.id === id) ?? sampleLeads[0] : null);
}

export async function getTasks(): Promise<FollowUpTask[]> {
  return request<FollowUpTask[]>(
    "/tasks",
    useSampleData()
      ? sampleLeads.flatMap((lead) => (lead.followUpTasks ?? []).map((task) => ({ ...task, lead })))
      : []
  );
}

export async function getRecentActivity(): Promise<LeadActivity[]> {
  return request<LeadActivity[]>(
    "/analytics/activity",
    useSampleData()
      ? sampleLeads.flatMap((lead) => (lead.activities ?? []).map((activity) => ({ ...activity, lead })))
      : []
  );
}

function groupBy<T>(items: T[], selector: (item: T) => string) {
  return items.reduce<Record<string, T[]>>((acc, item) => {
    const key = selector(item);
    acc[key] = acc[key] ?? [];
    acc[key].push(item);
    return acc;
  }, {});
}

function sampleDiscoveryResult(location: string): DiscoveryResult {
  const cards = sampleLeads.map((lead, index) => {
    const estimatedValue = Number(lead.estimatedValue ?? lead.property.estimatedValue ?? 0);
    const mortgageBalance = Math.max(0, estimatedValue - (index % 2 === 0 ? 68000 : 42000));
    const equity = estimatedValue - mortgageBalance;
    return {
      propertyId: lead.property.id,
      leadId: lead.id,
      address: lead.property.addressLine1,
      city: lead.property.city,
      state: lead.property.state,
      zip: lead.property.zip,
      coordinates: {
        latitude: 41.49 + index * 0.008,
        longitude: -81.68 - index * 0.006
      },
      badges: [
        lead.owner.isAbsenteeOwner ? "Absentee" : "Owner Occupied",
        equity > 50000 ? "High Equity" : "Moderate Equity",
        lead.status === "NEW" ? "Vacant" : "In CRM"
      ],
      financials: {
        estimatedValue,
        mortgageBalance,
        equity,
        lastSalePrice: estimatedValue - 35000,
        lastSaleDate: lead.createdAt
      },
      property: {
        beds: lead.property.beds,
        baths: lead.property.baths,
        squareFeet: lead.property.squareFeet,
        lotSize: lead.property.lotSize,
        yearBuilt: lead.property.yearBuilt,
        propertyType: lead.property.propertyType
      },
      owner: {
        id: lead.owner.id,
        name: lead.owner.fullName,
        isAbsenteeOwner: lead.owner.isAbsenteeOwner
      },
      lead: {
        status: lead.status,
        qualification: lead.qualification,
        assignedUserName: lead.assignedUser?.name
      },
      provider: {
        source: "sample_property_cache",
        cached: true
      }
    };
  });

  return {
    data: cards,
    pagination: { page: 1, limit: 25, total: cards.length, totalPages: 1 },
    facets: { "High Equity": cards.filter((card) => card.badges.includes("High Equity")).length, Absentee: cards.filter((card) => card.badges.includes("Absentee")).length },
    clusters: cards.map((card) => ({ latitude: card.coordinates!.latitude, longitude: card.coordinates!.longitude, count: 1 })),
    provider: { name: "sample_property_cache", cacheKey: location, cached: true }
  };
}
