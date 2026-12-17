"use client";

import { motion } from "framer-motion";
import { MapPin } from "lucide-react";
import { pipelineTone } from "@/lib/design";
import { money, titleCase } from "@/lib/format";
import { LeadStatus } from "@/lib/types";

export function AnimatedBarList({
  items,
  valueKey = "count",
  labelKey = "label",
  accent = "from-brand to-signal"
}: {
  items: Array<Record<string, string | number>>;
  valueKey?: string;
  labelKey?: string;
  accent?: string;
}) {
  const max = Math.max(...items.map((item) => Number(item[valueKey] ?? 0)), 1);

  return (
    <div className="space-y-3">
      {items.map((item, index) => {
        const value = Number(item[valueKey] ?? 0);
        return (
          <div key={`${item[labelKey]}-${index}`} className="grid grid-cols-[minmax(92px,140px)_1fr_64px] items-center gap-3 text-sm">
            <div className="truncate font-medium text-ink">{String(item[labelKey])}</div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-500/12">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${(value / max) * 100}%` }}
                transition={{ delay: index * 0.05, duration: 0.55, ease: "easeOut" }}
                className={`h-full rounded-full bg-gradient-to-r ${accent}`}
              />
            </div>
            <div className="text-right text-xs font-semibold text-muted">{value}</div>
          </div>
        );
      })}
    </div>
  );
}

export function PipelineFunnel({
  stages
}: {
  stages: Array<{ status: LeadStatus; count: number; estimatedValue?: number }>;
}) {
  const max = Math.max(...stages.map((stage) => stage.count), 1);
  return (
    <div className="space-y-2">
      {stages.map((stage, index) => {
        const tone = pipelineTone[stage.status];
        const width = 42 + (stage.count / max) * 58;
        return (
          <motion.div
            key={stage.status}
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.035 }}
            className="flex items-center gap-3"
          >
            <div className="w-32 truncate text-xs font-semibold text-muted">{titleCase(stage.status)}</div>
            <div className="min-w-0 flex-1">
              <div
                className={`h-9 rounded-md bg-gradient-to-r ${tone.bar} px-3 text-xs font-semibold text-white shadow-sm`}
                style={{ width: `${width}%` }}
              >
                <div className="flex h-full items-center justify-between gap-2">
                  <span>{stage.count} leads</span>
                  <span className="hidden sm:inline">{money(stage.estimatedValue)}</span>
                </div>
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

export function ClevelandMapPreview({
  points
}: {
  points: Array<{ label: string; value?: number; tone?: "hot" | "warm" | "cold" | "potential" }>;
}) {
  const visible = points.slice(0, 18);
  return (
    <div className="map-surface min-h-[280px] p-4">
      <div className="map-road left-4 top-14 w-[76%] rotate-[7deg]" />
      <div className="map-road left-10 top-36 w-[86%] -rotate-[4deg]" />
      <div className="map-road left-20 top-4 h-[240px] w-px rotate-[17deg]" />
      <div className="map-road right-24 top-8 h-[220px] w-px -rotate-[12deg]" />
      <div className="relative z-10 flex items-center justify-between">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-white/80">Map preview</div>
          <div className="mt-1 text-lg font-semibold text-white">Cleveland lead density</div>
        </div>
        <div className="rounded-md bg-white/18 px-2 py-1 text-xs font-semibold text-white ring-1 ring-white/20">
          {points.length} active
        </div>
      </div>
      {visible.map((point, index) => {
        const left = 12 + ((index * 17) % 74);
        const top = 28 + ((index * 23) % 54);
        const color =
          point.tone === "hot"
            ? "bg-rose-400 shadow-[0_0_22px_rgba(251,113,133,0.95)]"
            : point.tone === "potential"
              ? "bg-emerald-300 shadow-[0_0_22px_rgba(110,231,183,0.95)]"
              : point.tone === "warm"
                ? "bg-amber-300 shadow-[0_0_22px_rgba(252,211,77,0.9)]"
                : "bg-sky-300 shadow-[0_0_20px_rgba(125,211,252,0.85)]";
        return (
          <motion.div
            key={`${point.label}-${index}`}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: index * 0.035, type: "spring", stiffness: 240, damping: 16 }}
            className={`absolute h-2.5 w-2.5 rounded-full ${color}`}
            style={{ left: `${left}%`, top: `${top}%` }}
            title={point.label}
          />
        );
      })}
      <div className="absolute bottom-4 left-4 right-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {["Hot", "High potential", "Warm", "Cold"].map((label) => (
          <div key={label} className="rounded-md bg-white/14 px-2 py-1 text-xs font-semibold text-white ring-1 ring-white/18">
            <MapPin className="mr-1 inline" size={12} aria-hidden />
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}
