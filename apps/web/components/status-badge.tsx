import { clsx } from "clsx";
import { titleCase } from "@/lib/format";
import { leadTemperature, pipelineTone, priorityTone } from "@/lib/design";
import { LeadQualification, LeadStatus, TaskPriority } from "@/lib/types";

export function StatusBadge({
  value,
  type = "status"
}: {
  value: LeadStatus | LeadQualification | TaskPriority;
  type?: "status" | "qualification" | "priority";
}) {
  const style =
    type === "qualification"
      ? [
          leadTemperature[value as LeadQualification].bg,
          leadTemperature[value as LeadQualification].text,
          leadTemperature[value as LeadQualification].border,
          leadTemperature[value as LeadQualification].glow
        ]
      : type === "priority"
        ? priorityTone[value as TaskPriority]
        : [
            pipelineTone[value as LeadStatus].bg,
            pipelineTone[value as LeadStatus].text,
            pipelineTone[value as LeadStatus].border,
            pipelineTone[value as LeadStatus].glow
          ];

  return (
    <span className={clsx("inline-flex h-6 items-center rounded-md px-2 text-xs font-semibold ring-1 backdrop-blur", style)}>
      {titleCase(value)}
    </span>
  );
}
