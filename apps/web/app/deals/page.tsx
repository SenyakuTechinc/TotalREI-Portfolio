import Link from "next/link";
import { ArrowUpRight, BadgeDollarSign, FileText, Handshake, Send, TrendingUp } from "lucide-react";
import { LiquidCard } from "@/components/liquid-card";
import { MetricCard } from "@/components/metric-card";
import { PageTransition } from "@/components/motion-kit";
import { PageHeader } from "@/components/page-header";
import { getDeals, getDispositionCampaigns } from "@/lib/api";
import { money, titleCase } from "@/lib/format";

export default async function DealsPage() {
  const [deals, campaigns] = await Promise.all([getDeals(), getDispositionCampaigns()]);
  const latestAnalyses = deals.flatMap((deal) => deal.analyses ?? []);
  const maoTotal = latestAnalyses.reduce((sum, analysis) => sum + Number(analysis.mao ?? 0), 0);
  const offerCount = deals.reduce((sum, deal) => sum + (deal.offers?.length ?? 0), 0);

  return (
    <>
      <PageHeader eyebrow="Deal Analysis + Disposition" title="Deals / Offers" />
      <PageTransition>
        <div className="space-y-5 p-5 lg:p-8">
          <div className="grid gap-3 md:grid-cols-4">
            <MetricCard label="Deals" value={deals.length} icon={Handshake} detail="Property-centered opportunities" />
            <MetricCard label="MAO Total" value={maoTotal} prefix="$" compact icon={BadgeDollarSign} tone="from-emerald-400 to-teal-600" detail="Latest analysis snapshots" />
            <MetricCard label="Offers" value={offerCount} icon={TrendingUp} tone="from-brand to-signal" detail="Drafted or sent offers" />
            <MetricCard label="Campaigns" value={campaigns.length} icon={Send} tone="from-amber-400 to-orange-600" detail="Disposition packet work" />
          </div>

          <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
            <LiquidCard title="Deal Board" eyebrow="ARV / MAO / Repairs / Exit Strategy" animated={false}>
              <div className="overflow-x-auto">
                <table className="premium-table min-w-[980px] text-left text-sm">
                  <thead className="text-xs uppercase tracking-wide">
                    <tr>
                      <th className="px-3 py-2">Deal</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">ARV</th>
                      <th className="px-3 py-2">MAO</th>
                      <th className="px-3 py-2">Repairs</th>
                      <th className="px-3 py-2">Offer Range</th>
                      <th className="px-3 py-2">Exit</th>
                      <th className="px-3 py-2" aria-label="Open lead" />
                    </tr>
                  </thead>
                  <tbody>
                    {deals.map((deal) => {
                      const analysis = deal.analyses?.[0];
                      return (
                        <tr key={deal.id} className="border-t border-line/70">
                          <td className="px-3 py-3">
                            <div className="font-semibold text-ink">{deal.title}</div>
                            <div className="text-xs text-muted">{deal.property?.city}, {deal.property?.state}</div>
                          </td>
                          <td className="px-3 py-3 text-muted">{titleCase(deal.status)}</td>
                          <td className="px-3 py-3 font-semibold text-ink">{money(analysis?.arv)}</td>
                          <td className="px-3 py-3 font-semibold text-ink">{money(analysis?.mao)}</td>
                          <td className="px-3 py-3 text-muted">{money(analysis?.repairEstimate)}</td>
                          <td className="px-3 py-3 text-muted">{money(analysis?.offerLow)} - {money(analysis?.offerHigh)}</td>
                          <td className="px-3 py-3 text-muted">{analysis?.exitStrategy ?? deal.exitStrategy ?? "Wholesale"}</td>
                          <td className="px-3 py-3 text-right">
                            {deal.lead ? (
                              <Link href={`/leads/${deal.lead.id}`} className="ghost-button inline-flex h-8 w-8 items-center justify-center">
                                <ArrowUpRight size={16} aria-hidden />
                              </Link>
                            ) : null}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </LiquidCard>

            <LiquidCard title="Disposition Queue" eyebrow="Investor Packet Tracking">
              <div className="space-y-3">
                {campaigns.length ? campaigns.slice(0, 6).map((campaign) => (
                  <div key={campaign.id} className="rounded-md border border-line/70 bg-field/70 px-3 py-2">
                    <div className="flex items-center justify-between gap-3">
                      <div className="font-semibold text-ink">{campaign.name}</div>
                      <span className="text-xs font-semibold text-brand">{titleCase(campaign.status)}</span>
                    </div>
                    <div className="mt-1 text-xs text-muted">{campaign.investorPackets?.length ?? 0} packets, {campaign.events?.length ?? 0} tracked events</div>
                  </div>
                )) : (
                  <div className="rounded-md border border-line/70 bg-field/70 px-3 py-3 text-sm text-muted">
                    Campaigns will appear here after a deal is packaged for buyers.
                  </div>
                )}
                <div className="rounded-md border border-line/70 bg-field/70 px-3 py-2 text-sm">
                  <div className="flex items-center gap-2 font-semibold text-ink"><FileText size={16} aria-hidden /> Packet checklist</div>
                  <div className="mt-2 text-xs leading-5 text-muted">Photos, repairs, ARV, MAO, comps, map, rental analysis, buyer list, opens, clicks, and interest signals.</div>
                </div>
              </div>
            </LiquidCard>
          </div>
        </div>
      </PageTransition>
    </>
  );
}
