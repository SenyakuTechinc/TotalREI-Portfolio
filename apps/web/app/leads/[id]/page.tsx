import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BadgeDollarSign,
  Brain,
  Camera,
  FileText,
  Home,
  Landmark,
  ListChecks,
  Phone,
  ReceiptText,
  Send,
  UserRound,
  Wrench
} from "lucide-react";
import { CallActionForm, CompForm, MaoForm, StatusUpdateForm, TaskForm } from "@/components/lead-workflow-forms";
import { LiquidCard } from "@/components/liquid-card";
import { PageTransition } from "@/components/motion-kit";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { getLead } from "@/lib/api";
import { money, number, shortDate, titleCase } from "@/lib/format";

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lead = await getLead(id);
  if (!lead) notFound();

  const score = lead.scores?.[0];
  const mao = lead.maoCalculations?.[0];
  const latestCall = lead.calls?.[0];
  const aiFields = latestCall?.aiExtractedFields ?? {};
  const propertyAddress = `${lead.property.addressLine1}, ${lead.property.city}, ${lead.property.state} ${lead.property.zip}`;
  const debtEstimate = Number(lead.property.estimatedValue ?? lead.estimatedValue ?? 0) - Number(mao?.spread ?? 0);

  return (
    <>
      <PageHeader
        eyebrow="Property Workstation"
        title={lead.property.addressLine1}
        action={
          <Link href="/leads" className="focus-ring ghost-button inline-flex h-10 items-center gap-2 px-3 text-sm font-semibold">
            <ArrowLeft size={17} aria-hidden />
            Lead Pipeline
          </Link>
        }
      />
      <PageTransition>
        <div className="grid gap-5 p-5 xl:grid-cols-[minmax(0,1fr)_360px] lg:p-8">
          <main className="min-w-0 space-y-5">
            <section className="glass-card overflow-hidden">
              <div className="map-surface min-h-[260px] p-5">
                <div className="map-road left-8 top-20 w-[72%] rotate-[8deg]" />
                <div className="map-road left-4 top-44 w-[84%] -rotate-[5deg]" />
                <div className="map-road right-32 top-8 h-[230px] w-px rotate-[14deg]" />
                <div className="relative z-10 flex min-h-[220px] flex-col justify-between">
                  <div className="flex flex-wrap gap-2">
                    <StatusBadge value={lead.status} />
                    <StatusBadge value={lead.qualification} type="qualification" />
                    <StatusBadge value={lead.priority} type="priority" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-white/80">
                      <Home size={16} aria-hidden />
                      {propertyAddress}
                    </div>
                    <h2 className="mt-2 max-w-4xl text-3xl font-semibold text-white">{lead.owner.fullName}</h2>
                    <div className="mt-2 text-sm text-white/80">Lead score {score?.totalScore ?? 0} · {lead.source ?? "manual"} · {lead.assignedUser?.name ?? "Unassigned"}</div>
                  </div>
                </div>
              </div>
            </section>

            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <WorkstationMetric label="Estimated Value" value={money(lead.estimatedValue ?? lead.property.estimatedValue)} icon={BadgeDollarSign} />
              <WorkstationMetric label="Debt Estimate" value={money(debtEstimate)} icon={Landmark} />
              <WorkstationMetric label="MAO" value={money(mao?.maxAllowableOffer)} icon={ReceiptText} />
              <WorkstationMetric label="Repairs" value={money(mao?.repairEstimate)} icon={Wrench} />
            </div>

            <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
              <LiquidCard title="Property" eyebrow="Characteristics">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Fact label="Beds / Baths" value={`${lead.property.beds ?? "-"} / ${lead.property.baths ?? "-"}`} />
                  <Fact label="Square Feet" value={number(lead.property.squareFeet)} />
                  <Fact label="Lot Size" value={number(lead.property.lotSize)} />
                  <Fact label="Year Built" value={String(lead.property.yearBuilt ?? "Pending")} />
                  <Fact label="Property Type" value={lead.property.propertyType ?? "Residential"} />
                  <Fact label="Parcel" value={lead.property.parcelNumber ?? "Pending"} />
                </div>
              </LiquidCard>

              <LiquidCard title="Opportunity" eyebrow="Equity / Offer / Exit">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Fact label="ARV" value={money(mao?.arv)} />
                  <Fact label="Offer Range" value={`${money(mao?.maxAllowableOffer ? Number(mao.maxAllowableOffer) * 0.94 : 0)} - ${money(mao?.maxAllowableOffer)}`} />
                  <Fact label="Spread" value={money(mao?.spread)} />
                  <Fact label="Exit Strategy" value="Wholesale / Rental Buyer" />
                </div>
              </LiquidCard>
            </div>

            <LiquidCard title="Research Tabs" eyebrow="Overview / Property / Ownership / Mortgage / Tax / Comps / Media / Activity / Documents">
              <div className="grid gap-2 md:grid-cols-3 xl:grid-cols-6">
                {["Overview", "Property", "Ownership", "Mortgage", "Tax", "Comps", "Media", "Activity", "Documents"].map((tab) => (
                  <span key={tab} className="rounded-md border border-line/70 bg-field/70 px-3 py-2 text-center text-xs font-semibold text-muted">
                    {tab}
                  </span>
                ))}
              </div>
            </LiquidCard>

            <div className="grid gap-5 xl:grid-cols-[0.85fr_1.15fr]">
              <LiquidCard title="Seller Profile" eyebrow="Owner + Contact">
                <div className="space-y-3 text-sm">
                  <div className="flex items-center gap-2 font-semibold text-ink">
                    <UserRound size={17} aria-hidden />
                    {lead.owner.fullName}
                  </div>
                  <div className="text-muted">{lead.owner.isAbsenteeOwner ? "Absentee owner" : "Local owner"}</div>
                  {(lead.owner.contacts ?? []).map((contact) => (
                    <div key={contact.id} className="flex items-center justify-between gap-3 rounded-md border border-line/70 bg-field/70 px-3 py-2">
                      <span className="text-muted">{titleCase(contact.type)}</span>
                      <span className="truncate font-medium text-ink">{contact.value}</span>
                    </div>
                  ))}
                </div>
              </LiquidCard>

              <LiquidCard title="AI Intelligence" eyebrow="Human Approval Required" action={<Brain size={17} className="text-[color:var(--purple)]" aria-hidden />}>
                <div className="space-y-3">
                  <p className="text-sm leading-6 text-muted">
                    {latestCall?.aiSummary ?? "No AI summary has been drafted yet. Start or log a call, then draft a summary from notes or transcript."}
                  </p>
                  <div className="grid gap-2 sm:grid-cols-4">
                    <Fact label="Motivation" value={String(aiFields.motivation ?? "Pending")} />
                    <Fact label="Timeline" value={String(aiFields.timeline ?? "Pending")} />
                    <Fact label="Asking" value={String(aiFields.askingPrice ?? "Pending")} />
                    <Fact label="Condition" value={String(aiFields.propertyCondition ?? "Pending")} />
                  </div>
                </div>
              </LiquidCard>
            </div>

            <div className="grid gap-5 xl:grid-cols-[0.85fr_1.15fr]">
              <LiquidCard title="Call Controls" eyebrow="Voice Provider" action={<Phone size={17} className="text-brand" aria-hidden />}>
                <CallActionForm leadId={lead.id} contacts={lead.owner.contacts ?? []} calls={lead.calls ?? []} />
              </LiquidCard>

              <LiquidCard title="MAO Calculator" eyebrow="Deal Analysis">
                <div className="grid min-w-0 gap-3 md:grid-cols-[230px_1fr]">
                  <div className="grid gap-3 text-sm">
                    <Fact label="ARV" value={money(mao?.arv)} />
                    <Fact label="Repairs" value={money(mao?.repairEstimate)} />
                    <Fact label="Max Offer" value={money(mao?.maxAllowableOffer)} />
                  </div>
                  <MaoForm leadId={lead.id} />
                </div>
              </LiquidCard>
            </div>

            <div className="grid gap-5 xl:grid-cols-2">
              <LiquidCard title="Comparable Properties" eyebrow="Market Evidence">
                <div className="overflow-x-auto">
                  <table className="premium-table min-w-[520px] text-left text-sm">
                    <thead className="text-xs uppercase tracking-wide">
                      <tr>
                        <th className="px-2 py-2">Address</th>
                        <th className="px-2 py-2">Sale</th>
                        <th className="px-2 py-2">$/Sq Ft</th>
                        <th className="px-2 py-2">Miles</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(lead.comparableProperties ?? []).map((comp) => (
                        <tr key={comp.id} className="border-t border-line/70">
                          <td className="px-2 py-3">{comp.address}</td>
                          <td className="px-2 py-3">{money(comp.salePrice)}</td>
                          <td className="px-2 py-3">{money(comp.pricePerSqft)}</td>
                          <td className="px-2 py-3">{comp.distanceMiles ?? "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </LiquidCard>

              <LiquidCard title="Add Comp" eyebrow="Manual Comp Entry">
                <CompForm leadId={lead.id} />
              </LiquidCard>
            </div>

            <div className="grid gap-5 xl:grid-cols-3">
              <LiquidCard title="Media" eyebrow="Photos / Videos / Documents" action={<Camera size={17} className="text-brand" aria-hidden />}>
                <div className="rounded-md border border-line/70 bg-field/70 px-3 py-6 text-center text-sm text-muted">
                  Seller uploads and field photos will appear here after media requests are sent.
                </div>
              </LiquidCard>
              <LiquidCard title="Contracts" eyebrow="Drafts">
                <div className="space-y-3">
                  {(lead.contractDrafts ?? []).map((draft) => (
                    <div key={draft.id} className="flex items-center justify-between gap-3 rounded-md border border-line/70 bg-field/70 px-3 py-2 text-sm">
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-ink">{draft.template?.name ?? "Contract Draft"}</div>
                        <div className="text-xs text-muted">{money(draft.purchasePrice)} · {draft.status}</div>
                      </div>
                      <FileText size={17} className="shrink-0 text-muted" aria-hidden />
                    </div>
                  ))}
                </div>
              </LiquidCard>
              <LiquidCard title="Disposition" eyebrow="Buyer Packet">
                <div className="space-y-3 text-sm">
                  <div className="rounded-md border border-line/70 bg-field/70 px-3 py-2 text-muted">Packet will include photos, repairs, ARV, MAO, comps, map, rent support, and buyer interest tracking.</div>
                  <button className="focus-ring liquid-button inline-flex h-10 w-full items-center justify-center gap-2 font-semibold">
                    <Send size={16} aria-hidden />
                    Prepare Packet
                  </button>
                </div>
              </LiquidCard>
            </div>
          </main>

          <aside className="space-y-5 xl:sticky xl:top-5 xl:self-start">
            <LiquidCard title="Activity Rail" eyebrow="Calls / Texts / Tasks / Offers / Notes">
              <div className="space-y-3">
                <StatusUpdateForm leadId={lead.id} currentStatus={lead.status} />
                <TaskForm leadId={lead.id} />
              </div>
            </LiquidCard>

            <LiquidCard title="Recent Calls" eyebrow="Communication">
              <div className="space-y-3">
                {(lead.calls ?? []).slice(0, 4).map((call) => (
                  <div key={call.id} className="rounded-md border border-line/70 bg-field/70 px-3 py-2 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-semibold text-ink">{titleCase(call.disposition ?? call.status)}</span>
                      <span className="text-xs text-muted">{shortDate(call.createdAt)}</span>
                    </div>
                    {call.recordingUrl ? <div className="mt-1 text-xs text-muted">Recording saved</div> : null}
                  </div>
                ))}
              </div>
            </LiquidCard>

            <LiquidCard title="Tasks" eyebrow="Next Actions" action={<ListChecks size={17} className="text-brand" aria-hidden />}>
              <div className="space-y-3">
                {(lead.followUpTasks ?? []).slice(0, 5).map((task) => (
                  <div key={task.id} className="rounded-md border border-line/70 bg-field/70 px-3 py-2 text-sm">
                    <div className="font-semibold text-ink">{task.title}</div>
                    <div className="mt-1 text-xs text-muted">{task.assignedUser?.name ?? lead.assignedUser?.name ?? "Unassigned"} · {shortDate(task.dueDate)}</div>
                  </div>
                ))}
              </div>
            </LiquidCard>

            <LiquidCard title="Timeline" eyebrow="Unified History">
              <div className="space-y-3">
                {(lead.activities ?? []).slice(0, 8).map((activity) => (
                  <div key={activity.id} className="border-b border-line/70 pb-3 last:border-b-0 last:pb-0">
                    <div className="text-xs font-medium text-muted">{shortDate(activity.createdAt)} · {titleCase(activity.type)}</div>
                    <div className="mt-1 text-sm font-semibold text-ink">{activity.title}</div>
                    {activity.description ? <div className="text-sm text-muted">{activity.description}</div> : null}
                  </div>
                ))}
              </div>
            </LiquidCard>
          </aside>
        </div>
      </PageTransition>
    </>
  );
}

function WorkstationMetric({ label, value, icon: Icon }: { label: string; value: string; icon: typeof Home }) {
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

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-line/70 bg-field/70 px-3 py-2">
      <div className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</div>
      <div className="mt-1 break-words text-sm font-semibold text-ink">{value}</div>
    </div>
  );
}
