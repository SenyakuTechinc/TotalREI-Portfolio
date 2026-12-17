import { Building2, Mail, Phone, Plus, Send, Users } from "lucide-react";
import { LiquidCard } from "@/components/liquid-card";
import { MetricCard } from "@/components/metric-card";
import { PageTransition } from "@/components/motion-kit";
import { PageHeader } from "@/components/page-header";
import { getBuyers } from "@/lib/api";

export default async function BuyersPage() {
  const buyers = await getBuyers();
  const active = buyers.filter((buyer) => buyer.isActive).length;
  const marketCount = new Set(buyers.flatMap((buyer) => buyer.markets ?? [])).size;

  return (
    <>
      <PageHeader
        eyebrow="Disposition"
        title="Buyers"
        action={
          <button className="focus-ring liquid-button inline-flex h-10 items-center gap-2 px-3 text-sm font-semibold">
            <Plus size={17} aria-hidden />
            Add Buyer
          </button>
        }
      />
      <PageTransition>
        <div className="space-y-5 p-5 lg:p-8">
          <div className="grid gap-3 md:grid-cols-3">
            <MetricCard label="Buyers" value={buyers.length} icon={Users} detail="Investor contacts and companies" />
            <MetricCard label="Active" value={active} icon={Send} tone="from-emerald-400 to-teal-600" detail="Eligible for packet sends" />
            <MetricCard label="Markets" value={marketCount} icon={Building2} tone="from-brand to-signal" detail="Unique buy-box markets" />
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {buyers.map((buyer) => (
              <LiquidCard key={buyer.id} title={buyer.name} eyebrow={buyer.companyName ?? "Investor"} animated={false}>
                <div className="space-y-3 text-sm">
                  <div className="flex flex-wrap gap-1.5">
                    {(buyer.markets ?? []).map((market) => (
                      <span key={market} className="rounded-md bg-brand/10 px-2 py-1 text-xs font-semibold text-brand">
                        {market}
                      </span>
                    ))}
                  </div>
                  <div className="grid gap-2">
                    {buyer.email ? (
                      <div className="flex items-center gap-2 rounded-md border border-line/70 bg-field/70 px-3 py-2">
                        <Mail size={15} className="text-muted" aria-hidden />
                        <span className="truncate text-muted">{buyer.email}</span>
                      </div>
                    ) : null}
                    {buyer.phone ? (
                      <div className="flex items-center gap-2 rounded-md border border-line/70 bg-field/70 px-3 py-2">
                        <Phone size={15} className="text-muted" aria-hidden />
                        <span className="truncate text-muted">{buyer.phone}</span>
                      </div>
                    ) : null}
                  </div>
                  <div className="rounded-md border border-line/70 bg-field/70 px-3 py-2 text-xs leading-5 text-muted">
                    {buyer.notes ?? "No buy-box notes yet."}
                  </div>
                </div>
              </LiquidCard>
            ))}
          </div>
        </div>
      </PageTransition>
    </>
  );
}
