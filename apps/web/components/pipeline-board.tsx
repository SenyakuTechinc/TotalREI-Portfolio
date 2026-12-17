"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { apiHeaders, apiUrl } from "@/lib/api-client";
import { leadTemperature, pipelineTone } from "@/lib/design";
import { money, titleCase } from "@/lib/format";
import { Lead, LeadStatus } from "@/lib/types";
import { StatusBadge } from "./status-badge";

const stages: LeadStatus[] = [
  "NEW",
  "SKIP_TRACED",
  "CONTACTED",
  "INTERESTED",
  "APPOINTMENT_SET",
  "OFFER_MADE",
  "CONTRACT_SENT",
  "UNDER_CONTRACT",
  "CLOSED",
  "DEAD"
];

export function PipelineBoard({ leads }: { leads: Lead[] }) {
  const [items, setItems] = useState(leads);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const grouped = useMemo(() => {
    return Object.fromEntries(stages.map((stage) => [stage, items.filter((lead) => lead.status === stage)])) as Record<LeadStatus, Lead[]>;
  }, [items]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function moveLead(leadId: string, status: LeadStatus) {
    const before = items;
    const lead = before.find((candidate) => candidate.id === leadId);
    if (!lead || lead.status === status) return;

    setItems((current) => current.map((item) => item.id === leadId ? { ...item, status } : item));
    setToast(`Moving ${lead.owner.fullName} to ${titleCase(status)}`);

    const response = await fetch(`${apiUrl}/leads/${leadId}/status`, {
      method: "PATCH",
      headers: apiHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ status })
    });
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      setItems(before);
      setToast(body?.error?.message ?? "Status update failed");
      return;
    }
    setToast("Pipeline updated");
  }

  return (
    <div className="relative">
      {toast ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed bottom-5 right-5 z-50 rounded-md border border-line bg-[color:var(--bg-strong)] px-4 py-3 text-sm font-semibold text-ink shadow-lift backdrop-blur-xl"
        >
          {toast}
        </motion.div>
      ) : null}

      <div className="overflow-x-auto p-5 lg:p-8">
        <div className="grid min-w-[1480px] grid-cols-5 gap-4 xl:grid-cols-10">
          {stages.map((stage) => {
            const tone = pipelineTone[stage];
            const stageLeads = grouped[stage] ?? [];
            const stageValue = stageLeads.reduce((sum, lead) => sum + Number(lead.maoCalculations?.[0]?.maxAllowableOffer ?? lead.estimatedValue ?? 0), 0);
            return (
              <section
                key={stage}
                onDragOver={(event) => event.preventDefault()}
                onDrop={() => {
                  if (draggedId) void moveLead(draggedId, stage);
                  setDraggedId(null);
                }}
                className="glass-card min-h-[620px] overflow-hidden"
              >
                <div className={`h-1 bg-gradient-to-r ${tone.bar}`} />
                <div className="border-b border-line/70 px-3 py-3">
                  <StatusBadge value={stage} />
                  <div className="mt-3 grid gap-1 text-xs text-muted">
                    <span>{stageLeads.length} leads</span>
                    <span className="font-semibold text-ink">{money(stageValue)}</span>
                  </div>
                </div>
                <div className="space-y-2 p-2">
                  {stageLeads.map((lead) => {
                    const temp = leadTemperature[lead.qualification];
                    return (
                      <motion.div
                        key={lead.id}
                        layout
                        draggable
                        onDragStart={() => setDraggedId(lead.id)}
                        onDragEnd={() => setDraggedId(null)}
                        whileHover={{ y: -2, scale: 1.01 }}
                        transition={{ type: "spring", stiffness: 260, damping: 24 }}
                        className="rounded-md border border-line/70 bg-field/70 p-3 shadow-sm backdrop-blur transition hover:bg-[color:var(--bg-strong)]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-ink">{lead.owner.fullName}</div>
                            <div className="mt-1 truncate text-xs text-muted">{lead.property.addressLine1}</div>
                          </div>
                          <Link href={`/leads/${lead.id}`} className="ghost-button inline-flex h-7 w-7 shrink-0 items-center justify-center">
                            <ArrowUpRight size={14} aria-hidden />
                          </Link>
                        </div>
                        <div className="mt-3 flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-1.5">
                            <span className={`h-2 w-2 rounded-full bg-gradient-to-r ${temp.gradient} ${temp.glow}`} />
                            <span className="font-semibold text-muted">{lead.scores?.[0]?.totalScore ?? 0}</span>
                          </div>
                          <span className="font-semibold text-brand">{money(lead.maoCalculations?.[0]?.maxAllowableOffer)}</span>
                        </div>
                        <select
                          aria-label={`Quick status for ${lead.owner.fullName}`}
                          value={lead.status}
                          onChange={(event) => void moveLead(lead.id, event.currentTarget.value as LeadStatus)}
                          className="focus-ring field-surface mt-3 h-8 w-full px-2 text-xs"
                        >
                          {stages.map((option) => <option key={option} value={option}>{titleCase(option)}</option>)}
                        </select>
                      </motion.div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
