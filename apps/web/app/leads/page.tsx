import Link from "next/link";
import { ArrowUpRight, Download, Flame, Plus, Search, Upload, Users } from "lucide-react";
import { LiquidCard } from "@/components/liquid-card";
import { MetricCard } from "@/components/metric-card";
import { PageTransition } from "@/components/motion-kit";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { leadTemperature } from "@/lib/design";
import { getLeads } from "@/lib/api";
import { money, titleCase } from "@/lib/format";

export default async function LeadsPage() {
  const leads = await getLeads();
  const pipelineValue = leads.reduce((sum, lead) => sum + Number(lead.estimatedValue ?? lead.property.estimatedValue ?? 0), 0);
  const hotCount = leads.filter((lead) => ["HOT", "HIGH_POTENTIAL"].includes(lead.qualification)).length;

  return (
    <>
      <PageHeader
        eyebrow="CRM"
        title="Leads"
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/leads/import" className="focus-ring ghost-button inline-flex h-10 items-center gap-2 px-3 text-sm font-semibold">
              <Upload size={17} aria-hidden />
              Import
            </Link>
            <button className="focus-ring ghost-button inline-flex h-10 items-center gap-2 px-3 text-sm font-semibold">
              <Download size={17} aria-hidden />
              Export
            </button>
            <Link href="/leads/new" className="focus-ring liquid-button inline-flex h-10 items-center gap-2 px-3 text-sm font-semibold">
              <Plus size={17} aria-hidden />
              New Lead
            </Link>
          </div>
        }
      />
      <PageTransition>
        <div className="space-y-5 p-5 lg:p-8">
          <div className="grid gap-3 md:grid-cols-3">
            <MetricCard label="CRM Records" value={leads.length} icon={Users} tone="from-brand to-signal" detail="Tenant-scoped leads" />
            <MetricCard label="Hot / Potential" value={hotCount} icon={Flame} tone="from-orange-500 to-rose-600" detail="Needs immediate seller action" />
            <MetricCard label="Lead Value" value={pipelineValue} prefix="$" compact icon={ArrowUpRight} tone="from-emerald-400 to-teal-600" detail="Estimated property value" />
          </div>

          <LiquidCard>
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="relative md:w-96">
                <Search className="pointer-events-none absolute left-3 top-2.5 text-muted" size={17} aria-hidden />
                <input className="focus-ring field-surface h-10 w-full pl-10 pr-3 text-sm" placeholder="Search owner, address, city, or zip" />
              </div>
              <div className="flex flex-wrap gap-2">
                {["NEW", "CONTACTED", "INTERESTED", "OFFER_MADE", "UNDER_CONTRACT"].map((status) => (
                  <span key={status} className="rounded-md border border-line/70 bg-field/70 px-3 py-2 text-xs font-semibold text-muted">
                    {titleCase(status)}
                  </span>
                ))}
              </div>
            </div>
          </LiquidCard>

          <LiquidCard animated={false}>
            {leads.length ? (
              <div className="overflow-x-auto">
                <table className="premium-table min-w-[1040px] text-left text-sm">
                  <thead className="text-xs uppercase tracking-wide">
                    <tr>
                      <th className="px-3 py-2">Owner</th>
                      <th className="px-3 py-2">Property</th>
                      <th className="px-3 py-2">Temperature</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Priority</th>
                      <th className="px-3 py-2">Value</th>
                      <th className="px-3 py-2">Assigned</th>
                      <th className="px-3 py-2">Activity</th>
                      <th className="px-3 py-2" aria-label="Open lead" />
                    </tr>
                  </thead>
                  <tbody>
                    {leads.map((lead) => {
                      const temp = leadTemperature[lead.qualification];
                      return (
                        <tr key={lead.id} className="border-t border-line/70">
                          <td className="px-3 py-3">
                            <div className="font-semibold text-ink">{lead.owner.fullName}</div>
                            <div className="text-xs text-muted">{lead.source ?? "manual"}</div>
                          </td>
                          <td className="px-3 py-3 text-muted">
                            {lead.property.addressLine1}
                            <div className="text-xs text-muted">{lead.property.city}, {lead.property.state} {lead.property.zip}</div>
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex items-center gap-2">
                              <span className={`h-2.5 w-2.5 rounded-full bg-gradient-to-r ${temp.gradient} ${temp.glow}`} />
                              <StatusBadge value={lead.qualification} type="qualification" />
                            </div>
                          </td>
                          <td className="px-3 py-3"><StatusBadge value={lead.status} /></td>
                          <td className="px-3 py-3"><StatusBadge value={lead.priority} type="priority" /></td>
                          <td className="px-3 py-3 font-semibold text-ink">{money(lead.estimatedValue)}</td>
                          <td className="px-3 py-3 text-muted">{lead.assignedUser?.name ?? "Unassigned"}</td>
                          <td className="px-3 py-3 text-muted">{lead._count?.activities ?? lead.activities?.length ?? 0} events</td>
                          <td className="px-3 py-3 text-right">
                            <Link href={`/leads/${lead.id}`} className="ghost-button inline-flex h-8 w-8 items-center justify-center">
                              <ArrowUpRight size={16} aria-hidden />
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-16 text-center">
                <div className="text-lg font-semibold text-ink">No leads yet</div>
                <div className="mt-2 text-sm text-muted">Create or import your first acquisition lead.</div>
              </div>
            )}
          </LiquidCard>
        </div>
      </PageTransition>
    </>
  );
}
