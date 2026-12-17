import { LeadQualification, LeadStatus, TaskPriority } from "./types";

export const leadTemperature: Record<
  LeadQualification,
  {
    label: string;
    text: string;
    bg: string;
    border: string;
    glow: string;
    gradient: string;
  }
> = {
  COLD: {
    label: "Cold",
    text: "text-slate-700 dark:text-slate-200",
    bg: "bg-slate-500/12",
    border: "ring-slate-400/35",
    glow: "shadow-[0_0_28px_rgba(100,116,139,0.18)]",
    gradient: "from-slate-500 to-blue-500"
  },
  WARM: {
    label: "Warm",
    text: "text-amber-800 dark:text-amber-200",
    bg: "bg-amber-500/14",
    border: "ring-amber-400/45",
    glow: "shadow-[0_0_30px_rgba(245,158,11,0.22)]",
    gradient: "from-yellow-400 to-orange-500"
  },
  HOT: {
    label: "Hot",
    text: "text-rose-800 dark:text-rose-200",
    bg: "bg-rose-500/14",
    border: "ring-rose-400/50",
    glow: "shadow-[0_0_34px_rgba(244,63,94,0.26)]",
    gradient: "from-orange-500 to-rose-600"
  },
  HIGH_POTENTIAL: {
    label: "High Potential",
    text: "text-emerald-800 dark:text-emerald-200",
    bg: "bg-emerald-500/14",
    border: "ring-emerald-300/55",
    glow: "shadow-[0_0_36px_rgba(16,185,129,0.28)]",
    gradient: "from-emerald-400 to-lime-300"
  }
};

export const pipelineTone: Record<
  LeadStatus,
  {
    text: string;
    bg: string;
    border: string;
    glow: string;
    bar: string;
  }
> = {
  NEW: {
    text: "text-slate-700 dark:text-slate-200",
    bg: "bg-slate-500/12",
    border: "ring-slate-400/40",
    glow: "shadow-[0_0_30px_rgba(100,116,139,0.14)]",
    bar: "from-slate-400 to-slate-600"
  },
  SKIP_TRACED: {
    text: "text-cyan-700 dark:text-cyan-200",
    bg: "bg-cyan-500/12",
    border: "ring-cyan-400/40",
    glow: "shadow-[0_0_30px_rgba(34,211,238,0.14)]",
    bar: "from-cyan-400 to-blue-500"
  },
  CONTACTED: {
    text: "text-blue-700 dark:text-blue-200",
    bg: "bg-blue-500/12",
    border: "ring-blue-400/40",
    glow: "shadow-[0_0_30px_rgba(59,130,246,0.14)]",
    bar: "from-blue-400 to-sky-600"
  },
  INTERESTED: {
    text: "text-purple-700 dark:text-purple-200",
    bg: "bg-purple-500/12",
    border: "ring-purple-400/40",
    glow: "shadow-[0_0_30px_rgba(168,85,247,0.16)]",
    bar: "from-purple-400 to-fuchsia-600"
  },
  APPOINTMENT_SET: {
    text: "text-indigo-700 dark:text-indigo-200",
    bg: "bg-indigo-500/12",
    border: "ring-indigo-400/40",
    glow: "shadow-[0_0_30px_rgba(99,102,241,0.15)]",
    bar: "from-indigo-400 to-purple-500"
  },
  OFFER_MADE: {
    text: "text-amber-800 dark:text-amber-200",
    bg: "bg-amber-500/14",
    border: "ring-amber-400/45",
    glow: "shadow-[0_0_30px_rgba(245,158,11,0.18)]",
    bar: "from-amber-300 to-orange-500"
  },
  CONTRACT_SENT: {
    text: "text-orange-800 dark:text-orange-200",
    bg: "bg-orange-500/14",
    border: "ring-orange-400/45",
    glow: "shadow-[0_0_30px_rgba(249,115,22,0.18)]",
    bar: "from-orange-400 to-amber-600"
  },
  UNDER_CONTRACT: {
    text: "text-emerald-800 dark:text-emerald-200",
    bg: "bg-emerald-500/14",
    border: "ring-emerald-400/45",
    glow: "shadow-[0_0_30px_rgba(16,185,129,0.18)]",
    bar: "from-emerald-400 to-teal-600"
  },
  CLOSED: {
    text: "text-green-800 dark:text-green-200",
    bg: "bg-green-500/14",
    border: "ring-green-400/45",
    glow: "shadow-[0_0_30px_rgba(34,197,94,0.18)]",
    bar: "from-green-400 to-emerald-600"
  },
  DEAD: {
    text: "text-rose-800 dark:text-rose-200",
    bg: "bg-rose-500/12",
    border: "ring-rose-400/40",
    glow: "shadow-[0_0_30px_rgba(244,63,94,0.14)]",
    bar: "from-slate-500 to-rose-600"
  }
};

export const priorityTone: Record<TaskPriority, string> = {
  LOW: "bg-slate-500/12 text-slate-700 ring-slate-400/35 dark:text-slate-200",
  MEDIUM: "bg-blue-500/12 text-blue-700 ring-blue-400/35 dark:text-blue-200",
  HIGH: "bg-amber-500/14 text-amber-800 ring-amber-400/45 dark:text-amber-200",
  URGENT: "bg-rose-500/14 text-rose-800 ring-rose-400/45 dark:text-rose-200"
};
