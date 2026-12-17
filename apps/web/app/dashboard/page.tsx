import Link from "next/link";
import { ArrowUpRight, Flame, Phone, Plus, Target, Timer, Wallet } from "lucide-react";
import { LiquidCard } from "@/components/liquid-card";
import { MetricCard } from "@/components/metric-card";
import { PageTransition } from "@/components/motion-kit";
import { PageHeader } from "@/components/page-header";
import { AnimatedBarList, ClevelandMapPreview, PipelineFunnel } from "@/components/premium-charts";
import { StatusBadge } from "@/components/status-badge";
import { getLeads, getOverview, getPipeline, getRecentActivity, getSources, getTasks } from "@/lib/api";
import { money, shortDate, titleCase } from "@/lib/format";
import { FollowUpTask, Lead, LeadActivity, LeadStatus } from "@/lib/types";

type WithLead<T extends { lead?: Lead }> = T & { lead: Lead };

function hasLead<T extends { lead?: Lead }>(item: T): item is WithLead<T> {
  return Boolean(item.lead);
}

export default async function DashboardPage() {
  const [overview, pipeline, sources, leads, tasks, activity] = await Promise.all([
    getOverview(),
    getPipeline(),
    getSources(),
    getLeads(),
    getTasks(),
    getRecentActivity()
  ]);
  const hotLeads = leads.filter((lead) => ["HOT", "HIGH_POTENTIAL"].includes(lead.qualification)).slice(0, 4);
  const followUps = tasks.filter((task): task is WithLead<FollowUpTask> => task.status === "OPEN" && hasLead(task)).slice(0, 5);
  const recentActivity = activity.filter((item): item is WithLead<LeadActivity> => hasLead(item)).slice(0, 7);
  const offersMade = leads.filter((lead) => ["OFFER_MADE", "CONTRACT_SENT", "UNDER_CONTRACT"].includes(lead.status)).length;
  const callsToday = leads.reduce((sum, lead) => sum + (lead.calls?.length ?? 0), 0);

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Acquisition Dashboard"
        action={
          <Link
            href="/leads/new"
            className="focus-ring liquid-button inline-flex h-10 items-center gap-2 px-3 text-sm font-semibold"
          >
            <Plus size={17} aria-hidden />
            New Lead
          </Link>
        }
      />
      <PageTransition>
        <div className="space-y-5 p-5 lg:p-8">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <MetricCard label="Pipeline Value" value={overview.pipelineValue} prefix="$" compact icon={Wallet} tone="from-emerald-400 to-teal-600" detail="Active acquisition value" />
            <MetricCard label="Hot Sellers" value={overview.hotLeads} icon={Flame} tone="from-orange-500 to-rose-600" detail="Hot + high potential" />
            <MetricCard label="Calls Today" value={callsToday || overview.callsThisWeek} icon={Phone} tone="from-blue-400 to-sky-600" detail="Demo provider synced" />
            <MetricCard label="Offers Made" value={offersMade || overview.offersPending} icon={Target} tone="from-amber-300 to-orange-500" detail="Offer and contract stages" />
            <MetricCard label="Follow-ups Due" value={overview.followUpsDue} icon={Timer} tone="from-purple-400 to-fuchsia-600" detail="Needs attention" />
          </div>

          <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
            <LiquidCard title="Pipeline Funnel" eyebrow="Revenue Path">
              <PipelineFunnel stages={pipeline.map((stage) => ({
                status: stage.status as LeadStatus,
                count: stage.count,
                estimatedValue: Number(stage.estimatedValue ?? 0)
              }))} />
            </LiquidCard>

            <LiquidCard title="Follow-ups" eyebrow="Next Best Action">
              <div className="space-y-3">
                {followUps.map((task) => (
                  <Link
                    key={task.id}
                    href={`/leads/${task.lead.id}`}
                    className="focus-ring flex items-center justify-between gap-3 rounded-md border border-line/70 bg-field/60 px-3 py-2 transition hover:bg-[color:var(--bg-strong)]"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-ink">{task.title}</div>
                      <div className="truncate text-xs text-muted">{task.lead.owner.fullName} - {task.lead.property.addressLine1}</div>
                    </div>
                    <div className="shrink-0 text-xs font-medium text-offer">{shortDate(task.dueDate)}</div>
                  </Link>
                ))}
              </div>
            </LiquidCard>
          </div>

          <div className="grid gap-5 xl:grid-cols-[0.82fr_1.18fr]">
            <LiquidCard title="Lead Sources" eyebrow="Demand Channels">
              <AnimatedBarList
                items={sources.map((source) => ({ label: titleCase(source.source), count: source.count }))}
                accent="from-brand to-signal"
              />
            </LiquidCard>

            <ClevelandMapPreview
              points={leads.map((lead) => ({
                label: `${lead.owner.fullName} - ${lead.property.addressLine1}`,
                tone:
                  lead.qualification === "HOT"
                    ? "hot"
                    : lead.qualification === "HIGH_POTENTIAL"
                      ? "potential"
                      : lead.qualification === "WARM"
                        ? "warm"
                        : "cold"
              }))}
            />
          </div>

          <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
            <LiquidCard title="Hot Sellers" eyebrow="Highest Intent">
              <div className="overflow-x-auto">
                <table className="premium-table min-w-[640px] text-left text-sm">
                  <thead className="text-xs uppercase tracking-wide">
                    <tr>
                      <th className="px-3 py-2">Owner</th>
                      <th className="px-3 py-2">Property</th>
                      <th className="px-3 py-2">Score</th>
                      <th className="px-3 py-2">Stage</th>
                      <th className="px-3 py-2">Value</th>
                      <th className="px-3 py-2" aria-label="Open lead" />
                    </tr>
                  </thead>
                  <tbody>
                    {hotLeads.map((lead) => (
                      <tr key={lead.id} className="border-t border-line/70">
                        <td className="px-3 py-3 font-semibold text-ink">{lead.owner.fullName}</td>
                        <td className="px-3 py-3 text-muted">{lead.property.addressLine1}, {lead.property.city}</td>
                        <td className="px-3 py-3">{lead.scores?.[0]?.totalScore ?? 0}</td>
                        <td className="px-3 py-3"><StatusBadge value={lead.status} /></td>
                        <td className="px-3 py-3">{money(lead.estimatedValue ?? lead.property.estimatedValue)}</td>
                        <td className="px-3 py-3 text-right">
                          <Link href={`/leads/${lead.id}`} className="ghost-button inline-flex h-8 w-8 items-center justify-center">
                            <ArrowUpRight size={16} aria-hidden />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </LiquidCard>

            <LiquidCard title="Recent Activity" eyebrow="Live Deal Desk">
              <div className="space-y-3">
                {recentActivity.map((activity) => (
                  <Link key={activity.id} href={`/leads/${activity.lead.id}`} className="block rounded-md border border-line/70 bg-field/60 px-3 py-2 transition hover:bg-[color:var(--bg-strong)]">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-ink">{activity.title}</div>
                        <div className="truncate text-xs text-muted">{activity.lead.owner.fullName}</div>
                      </div>
                      <span className="text-xs text-muted">{shortDate(activity.createdAt)}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </LiquidCard>
          </div>
        </div>
      </PageTransition>
    </>
  );
}
