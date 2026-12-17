import { BarChart3, MapPinned, TrendingUp, Users } from "lucide-react";
import { LiquidCard } from "@/components/liquid-card";
import { MetricCard } from "@/components/metric-card";
import { PageTransition } from "@/components/motion-kit";
import { PageHeader } from "@/components/page-header";
import { AnimatedBarList, ClevelandMapPreview } from "@/components/premium-charts";
import { getDealMetrics, getGeography, getOverview, getReps, getSources } from "@/lib/api";
import { money, number, titleCase } from "@/lib/format";

export default async function AnalyticsPage() {
  const [overview, sources, reps, geography, deals] = await Promise.all([
    getOverview(),
    getSources(),
    getReps(),
    getGeography(),
    getDealMetrics()
  ]);

  return (
    <>
      <PageHeader eyebrow="Reporting" title="Analytics" />
      <PageTransition>
        <div className="space-y-5 p-5 lg:p-8">
          <div className="grid gap-3 md:grid-cols-4">
            <MetricCard icon={BarChart3} label="Leads" value={overview.totalLeads} tone="from-brand to-signal" detail="Total CRM records" />
            <MetricCard icon={TrendingUp} label="Hot Leads" value={overview.hotLeads} tone="from-orange-500 to-rose-600" detail="High-intent sellers" />
            <MetricCard icon={Users} label="Offers Pending" value={overview.offersPending} tone="from-amber-300 to-orange-500" detail="Needs contract motion" />
            <MetricCard icon={MapPinned} label="Pipeline" value={overview.pipelineValue} prefix="$" compact tone="from-emerald-400 to-teal-600" detail="Current value" />
          </div>

          <div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
            <LiquidCard title="Lead Sources" eyebrow="Channel Mix">
              <AnimatedBarList
                items={sources.map((source) => ({
                  label: titleCase(source.source),
                  count: source.count
                }))}
                accent="from-brand to-signal"
              />
            </LiquidCard>

            <LiquidCard title="Representative Performance" eyebrow="Assignment Value">
              <div className="space-y-3">
                {reps.map((rep) => (
                  <div key={rep.name} className="grid gap-3 rounded-md border border-line/70 bg-field/70 px-3 py-3 text-sm sm:grid-cols-[1fr_160px] sm:items-center">
                    <div>
                      <div className="font-semibold text-ink">{rep.name}</div>
                      <div className="text-xs text-muted">{rep.count} assigned leads</div>
                    </div>
                    <div className="text-left font-semibold text-brand sm:text-right">{money(rep.estimatedValue)}</div>
                  </div>
                ))}
              </div>
            </LiquidCard>
          </div>

          <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
            <ClevelandMapPreview
              points={geography.flatMap((geo) =>
                Array.from({ length: Math.max(1, Math.min(geo.count, 5)) }).map((_, index) => ({
                  label: `${geo.city} ${geo.zip} ${index + 1}`,
                  tone: geo.hot > 0 ? "hot" : "cold" as const
                }))
              )}
            />

            <LiquidCard title="Geography" eyebrow="Cleveland Pockets">
              <div className="space-y-2">
                {geography.map((geo) => (
                  <div key={`${geo.city}-${geo.zip}`} className="flex items-center justify-between rounded-md border border-line/70 bg-field/70 px-3 py-2 text-sm">
                    <div>
                      <div className="font-semibold text-ink">{geo.city}, {geo.state}</div>
                      <div className="text-xs text-muted">{geo.zip} - {geo.hot} hot</div>
                    </div>
                    <div className="font-semibold text-ink">{geo.count}</div>
                  </div>
                ))}
              </div>
            </LiquidCard>
          </div>

          <LiquidCard title="Deal Metrics" eyebrow="Offer Quality">
            <div className="grid gap-4 xl:grid-cols-[260px_1fr]">
              <div className="rounded-md border border-line/70 bg-field/70 p-4">
                <div className="text-xs font-semibold uppercase tracking-wide text-muted">Average Offer</div>
                <div className="mt-2 text-3xl font-semibold text-ink">{money(deals.averageOffer)}</div>
                <div className="mt-1 text-xs text-muted">{number(deals.count)} MAO calculations</div>
              </div>
              <div className="grid gap-2 md:grid-cols-2">
                {deals.latest.slice(0, 8).map((deal) => (
                  <div key={deal.id} className="flex items-center justify-between gap-3 rounded-md border border-line/70 bg-field/70 px-3 py-2 text-sm">
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-ink">{deal.ownerName}</div>
                      <div className="truncate text-xs text-muted">{deal.propertyAddress}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-brand">{money(deal.maxAllowableOffer)}</div>
                      <div className="text-xs text-muted">{money(deal.spread)} spread</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </LiquidCard>
        </div>
      </PageTransition>
    </>
  );
}
