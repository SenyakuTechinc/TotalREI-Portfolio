import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BadgeDollarSign, Building2, FileText, Home, Landmark } from "lucide-react";
import { LiquidCard } from "@/components/liquid-card";
import { PageTransition } from "@/components/motion-kit";
import { PageHeader } from "@/components/page-header";
import { getProperty } from "@/lib/api";
import { money, number, titleCase } from "@/lib/format";

export default async function PropertyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const property = await getProperty(id);
  if (!property) notFound();
  const lead = property.leads?.[0];
  const value = property.valuationSnapshots?.[0]?.estimatedValue ?? property.estimatedValue;
  const mortgageBalance = property.mortgages?.reduce((sum, mortgage) => sum + Number(mortgage.estimatedBalance ?? mortgage.loanAmount ?? 0), 0) ?? 0;

  return (
    <>
      <PageHeader
        eyebrow="Property Workstation"
        title={property.addressLine1}
        action={
          <Link href="/properties" className="focus-ring ghost-button inline-flex h-10 items-center gap-2 px-3 text-sm font-semibold">
            <ArrowLeft size={17} aria-hidden />
            Properties
          </Link>
        }
      />
      <PageTransition>
        <div className="grid gap-5 p-5 lg:grid-cols-[1fr_340px] lg:p-8">
          <section className="space-y-5">
            <div className="grid gap-3 md:grid-cols-4">
              <Summary label="Value" value={money(value)} icon={BadgeDollarSign} />
              <Summary label="Debt" value={money(mortgageBalance)} icon={Landmark} />
              <Summary label="Sq Ft" value={number(property.squareFeet)} icon={Building2} />
              <Summary label="Year" value={String(property.yearBuilt ?? "-")} icon={Home} />
            </div>

            <LiquidCard title="Research Tabs" eyebrow="Overview / Property / Ownership / Mortgage / Tax / Comps / Media / Activity / Documents">
              <div className="grid gap-3 md:grid-cols-3">
                {[
                  ["Property", property.propertyType ?? "Residential"],
                  ["Owner", lead?.owner.fullName ?? "Unknown"],
                  ["Lead Status", lead ? titleCase(lead.status) : "Discovery Only"],
                  ["Beds / Baths", `${property.beds ?? "-"} / ${property.baths ?? "-"}`],
                  ["Lot", number(property.lotSize)],
                  ["Parcel", property.parcelNumber ?? "Pending"]
                ].map(([label, valueText]) => (
                  <div key={label} className="rounded-md border border-line/70 bg-field/70 px-3 py-2">
                    <div className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</div>
                    <div className="mt-1 break-words text-sm font-semibold text-ink">{valueText}</div>
                  </div>
                ))}
              </div>
            </LiquidCard>
          </section>

          <aside className="space-y-5">
            <LiquidCard title="Activity Rail" eyebrow="Always Visible">
              <div className="space-y-3 text-sm">
                {lead ? (
                  <Link href={`/leads/${lead.id}`} className="focus-ring liquid-button inline-flex h-10 w-full items-center justify-center gap-2 text-sm font-semibold">
                    Open Lead Workstation
                  </Link>
                ) : (
                  <div className="rounded-md border border-line/70 bg-field/70 px-3 py-2 text-muted">No CRM lead has been created from this property yet.</div>
                )}
                <div className="rounded-md border border-line/70 bg-field/70 px-3 py-2">
                  <div className="font-semibold text-ink">Recent Media</div>
                  <div className="mt-1 text-xs text-muted">{property.mediaAssets?.length ?? 0} assets linked</div>
                </div>
                <div className="rounded-md border border-line/70 bg-field/70 px-3 py-2">
                  <div className="font-semibold text-ink">Documents</div>
                  <div className="mt-1 flex items-center gap-2 text-xs text-muted"><FileText size={14} aria-hidden /> Packet-ready once a deal is created</div>
                </div>
              </div>
            </LiquidCard>
          </aside>
        </div>
      </PageTransition>
    </>
  );
}

function Summary({ label, value, icon: Icon }: { label: string; value: string; icon: typeof Home }) {
  return (
    <div className="glass-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</div>
          <div className="mt-2 text-xl font-semibold text-ink">{value}</div>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-brand/10 text-brand ring-1 ring-brand/20">
          <Icon size={19} aria-hidden />
        </div>
      </div>
    </div>
  );
}
