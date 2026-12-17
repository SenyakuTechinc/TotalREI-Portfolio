import Link from "next/link";
import { Bookmark, CheckSquare, Filter, Home, Layers, MapPin, MousePointer2, Search, SlidersHorizontal } from "lucide-react";
import { PageTransition } from "@/components/motion-kit";
import { PageHeader } from "@/components/page-header";
import { getDiscovery } from "@/lib/api";
import { money, number, titleCase } from "@/lib/format";

export default async function LeadDiscoveryPage({
  searchParams
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = (await searchParams) ?? {};
  const location = typeof params.q === "string" && params.q.trim() ? params.q.trim() : "Cleveland";
  const discovery = await getDiscovery(location);
  const totalValue = discovery.data.reduce((sum, card) => sum + Number(card.financials.estimatedValue ?? 0), 0);

  return (
    <>
      <PageHeader
        eyebrow="Lead Discovery"
        title="Property search"
        action={
          <div className="flex flex-wrap gap-2">
            <button className="focus-ring ghost-button inline-flex h-10 items-center gap-2 px-3 text-sm font-semibold">
              <Bookmark size={17} aria-hidden />
              Save Search
            </button>
            <button className="focus-ring liquid-button inline-flex h-10 items-center gap-2 px-3 text-sm font-semibold">
              <CheckSquare size={17} aria-hidden />
              Bulk Select
            </button>
          </div>
        }
      />
      <PageTransition>
        <div className="space-y-4 p-5 lg:p-8">
          <div className="glass-card overflow-hidden">
            <div className="grid gap-3 border-b border-line/70 p-4 xl:grid-cols-[minmax(280px,420px)_1fr_auto]">
              <form className="relative" action="/leads/discovery">
                <Search className="pointer-events-none absolute left-3 top-2.5 text-muted" size={17} aria-hidden />
                <input
                  name="q"
                  defaultValue={location}
                  className="focus-ring field-surface h-10 w-full pl-10 pr-3 text-sm"
                  placeholder="Address, zip, city, county, owner, or parcel"
                />
              </form>
              <div className="flex gap-2 overflow-x-auto">
                {["Vacant", "High Equity", "Absentee", "Pre-Foreclosure", "Tax Delinquent", "Free & Clear", "Probate", "Code Violations"].map((filter) => (
                  <span key={filter} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-md border border-line/70 bg-field/80 px-3 text-xs font-semibold text-muted">
                    <Filter size={14} aria-hidden />
                    {filter}
                  </span>
                ))}
              </div>
              <button className="focus-ring ghost-button inline-flex h-10 items-center justify-center gap-2 px-3 text-sm font-semibold">
                <SlidersHorizontal size={17} aria-hidden />
                Filters
              </button>
            </div>

            <div className="grid min-h-[680px] xl:grid-cols-[minmax(0,1fr)_410px]">
              <section className="relative min-h-[520px] border-b border-line/70 xl:border-b-0 xl:border-r">
                <div className="map-surface absolute inset-0 rounded-none">
                  <div className="map-road left-10 top-16 w-[76%] rotate-[8deg]" />
                  <div className="map-road left-2 top-52 w-[92%] -rotate-[6deg]" />
                  <div className="map-road left-28 top-8 h-[86%] w-px rotate-[15deg]" />
                  <div className="map-road right-24 top-10 h-[82%] w-px -rotate-[9deg]" />
                  <div className="map-road bottom-24 left-8 w-[86%] rotate-[2deg]" />

                  {discovery.clusters.slice(0, 8).map((cluster, index) => (
                    <div
                      key={`${cluster.latitude}-${cluster.longitude}-${index}`}
                      className="absolute z-10 flex h-9 w-9 items-center justify-center rounded-md bg-brand text-sm font-bold text-white shadow-[0_12px_28px_rgba(15,139,141,0.28)]"
                      style={{ left: `${18 + (index * 17) % 66}%`, top: `${18 + (index * 23) % 58}%` }}
                      title={`${cluster.count} properties`}
                    >
                      {cluster.count}
                    </div>
                  ))}

                  {discovery.data.slice(0, 10).map((card, index) => (
                    <Link
                      key={card.propertyId}
                      href={card.leadId ? `/leads/${card.leadId}` : `/properties/${card.propertyId}`}
                      className="absolute z-20 flex h-8 w-8 items-center justify-center rounded-full bg-white text-brand shadow-[0_10px_28px_rgba(18,32,51,0.22)] ring-2 ring-brand/30"
                      style={{ left: `${12 + (index * 19) % 72}%`, top: `${14 + (index * 29) % 68}%` }}
                      title={card.address}
                    >
                      <Home size={17} aria-hidden />
                    </Link>
                  ))}
                </div>

                <div className="absolute left-4 top-4 z-30 flex flex-wrap gap-2">
                  <button className="focus-ring ghost-button inline-flex h-9 items-center gap-2 px-3 text-sm font-semibold">
                    <MousePointer2 size={16} aria-hidden />
                    Draw
                  </button>
                  <button className="focus-ring ghost-button inline-flex h-9 items-center gap-2 px-3 text-sm font-semibold">
                    <Layers size={16} aria-hidden />
                    Heatmap
                  </button>
                </div>

                <div className="absolute bottom-4 left-4 right-4 z-30 grid gap-3 md:grid-cols-3">
                  <MapStat label="Properties" value={number(discovery.pagination.total)} />
                  <MapStat label="Pipeline Value" value={money(totalValue)} />
                  <MapStat label="Provider" value={discovery.provider.name.replace(/_/g, " ")} />
                </div>
              </section>

              <aside className="flex min-h-0 flex-col bg-[color:var(--bg-strong)]/70">
                <div className="flex items-center justify-between gap-3 border-b border-line/70 p-4">
                  <div>
                    <div className="text-sm font-semibold text-ink">{discovery.pagination.total} Properties</div>
                    <div className="text-xs text-muted">Sorted by equity and cached discovery signals</div>
                  </div>
                  <button className="focus-ring liquid-button inline-flex h-9 items-center gap-2 px-3 text-sm font-semibold">
                    Actions
                  </button>
                </div>

                <div className="grid max-h-[620px] gap-3 overflow-y-auto p-4">
                  {discovery.data.map((card) => (
                    <article key={card.propertyId} className="rounded-md border border-line/70 bg-field/80 p-3">
                      <div className="flex items-start gap-3">
                        <input type="checkbox" className="mt-1 h-5 w-5 rounded border-line" aria-label={`Select ${card.address}`} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="text-2xl font-semibold text-ink">{money(card.financials.estimatedValue)}</div>
                              <Link href={card.leadId ? `/leads/${card.leadId}` : `/properties/${card.propertyId}`} className="mt-1 block truncate text-sm font-semibold text-brand">
                                {card.address} {card.city}, {card.state} {card.zip}
                              </Link>
                            </div>
                            <MapPin className="shrink-0 text-brand" size={18} aria-hidden />
                          </div>

                          <div className="mt-3 grid grid-cols-4 gap-2 text-xs font-semibold text-muted">
                            <span>{card.property.beds ?? "-"} beds</span>
                            <span>{card.property.baths ?? "-"} baths</span>
                            <span>{number(card.property.squareFeet)} sqft</span>
                            <span>{number(card.property.lotSize)} lot</span>
                          </div>

                          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-line/70 pt-3 text-xs">
                            <Metric label="Equity" value={money(card.financials.equity)} />
                            <Metric label="Loan Bal." value={money(card.financials.mortgageBalance)} />
                            <Metric label="Last Sale" value={card.financials.lastSaleDate ? titleCase(card.lead.status ?? "tracked") : "Unknown"} />
                          </div>

                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {card.badges.slice(0, 5).map((badge) => (
                              <span key={badge} className="rounded-md bg-brand/10 px-2 py-1 text-[11px] font-semibold text-brand">
                                {badge}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </aside>
            </div>
          </div>
        </div>
      </PageTransition>
    </>
  );
}

function MapStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-white/50 bg-white/82 px-3 py-2 shadow-sm backdrop-blur">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-1 truncate text-sm font-bold text-slate-900">{value}</div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="font-semibold uppercase tracking-wide text-muted">{label}</div>
      <div className="mt-1 font-bold text-ink">{value}</div>
    </div>
  );
}
