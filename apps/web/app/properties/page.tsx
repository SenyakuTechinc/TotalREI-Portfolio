import Link from "next/link";
import { ArrowUpRight, Building2, Camera, DollarSign, Home, Landmark } from "lucide-react";
import { LiquidCard } from "@/components/liquid-card";
import { MetricCard } from "@/components/metric-card";
import { PageTransition } from "@/components/motion-kit";
import { PageHeader } from "@/components/page-header";
import { getProperties } from "@/lib/api";
import { money, number, titleCase } from "@/lib/format";

export default async function PropertiesPage() {
  const properties = await getProperties();
  const withLead = properties.filter((property) => property.leads?.length).length;
  const withMedia = properties.filter((property) => property.mediaAssets?.length).length;
  const value = properties.reduce((sum, property) => sum + Number(property.valuationSnapshots?.[0]?.estimatedValue ?? property.estimatedValue ?? 0), 0);

  return (
    <>
      <PageHeader eyebrow="Property Intelligence" title="Properties" />
      <PageTransition>
        <div className="space-y-5 p-5 lg:p-8">
          <div className="grid gap-3 md:grid-cols-4">
            <MetricCard label="Properties" value={properties.length} icon={Home} detail="Tenant-scoped property records" />
            <MetricCard label="With Leads" value={withLead} icon={Building2} tone="from-brand to-signal" detail="Linked to CRM activity" />
            <MetricCard label="With Media" value={withMedia} icon={Camera} tone="from-emerald-400 to-teal-600" detail="Photos, video, or documents" />
            <MetricCard label="Portfolio Value" value={value} prefix="$" compact icon={DollarSign} tone="from-amber-400 to-orange-600" detail="Latest known value" />
          </div>

          <LiquidCard animated={false}>
            <div className="overflow-x-auto">
              <table className="premium-table min-w-[1060px] text-left text-sm">
                <thead className="text-xs uppercase tracking-wide">
                  <tr>
                    <th className="px-3 py-2">Property</th>
                    <th className="px-3 py-2">Owner / Lead</th>
                    <th className="px-3 py-2">Type</th>
                    <th className="px-3 py-2">Beds</th>
                    <th className="px-3 py-2">Sq Ft</th>
                    <th className="px-3 py-2">Value</th>
                    <th className="px-3 py-2">Debt Signals</th>
                    <th className="px-3 py-2">Deal</th>
                    <th className="px-3 py-2" aria-label="Open" />
                  </tr>
                </thead>
                <tbody>
                  {properties.map((property) => {
                    const lead = property.leads?.[0];
                    const mortgageBalance = property.mortgages?.reduce((sum, mortgage) => sum + Number(mortgage.estimatedBalance ?? mortgage.loanAmount ?? 0), 0) ?? 0;
                    const detailHref = lead ? `/leads/${lead.id}` : `/properties/${property.id}`;
                    return (
                      <tr key={property.id} className="border-t border-line/70">
                        <td className="px-3 py-3">
                          <div className="font-semibold text-ink">{property.addressLine1}</div>
                          <div className="text-xs text-muted">{property.city}, {property.state} {property.zip}</div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="font-medium text-ink">{lead?.owner.fullName ?? "No seller profile"}</div>
                          <div className="text-xs text-muted">{lead ? titleCase(lead.status) : "Discovery-only property"}</div>
                        </td>
                        <td className="px-3 py-3 text-muted">{property.propertyType ?? "Residential"}</td>
                        <td className="px-3 py-3 text-muted">{property.beds ?? "-"}</td>
                        <td className="px-3 py-3 text-muted">{number(property.squareFeet)}</td>
                        <td className="px-3 py-3 font-semibold text-ink">{money(property.valuationSnapshots?.[0]?.estimatedValue ?? property.estimatedValue)}</td>
                        <td className="px-3 py-3">
                          <div className="inline-flex items-center gap-2 rounded-md bg-field px-2 py-1 text-xs font-semibold text-muted">
                            <Landmark size={14} aria-hidden />
                            {money(mortgageBalance)}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-muted">{property.deals?.[0]?.status ? titleCase(property.deals[0].status) : "No deal"}</td>
                        <td className="px-3 py-3 text-right">
                          <Link href={detailHref} className="ghost-button inline-flex h-8 w-8 items-center justify-center">
                            <ArrowUpRight size={16} aria-hidden />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </LiquidCard>
        </div>
      </PageTransition>
    </>
  );
}
