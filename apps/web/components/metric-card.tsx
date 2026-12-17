import { LucideIcon } from "lucide-react";
import { AnimatedNumber } from "./motion-kit";

export function MetricCard({
  label,
  value,
  icon: Icon,
  prefix,
  suffix,
  compact,
  tone = "from-brand to-signal",
  detail
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  prefix?: string;
  suffix?: string;
  compact?: boolean;
  tone?: string;
  detail?: string;
}) {
  return (
    <div className="glass-card overflow-hidden">
      <div className={`h-1 bg-gradient-to-r ${tone} animated-gradient`} />
      <div className="p-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</div>
            <div className="mt-2 text-2xl font-semibold text-ink">
              <AnimatedNumber value={value} prefix={prefix} suffix={suffix} compact={compact} />
            </div>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-brand/10 text-brand ring-1 ring-brand/20">
            <Icon size={20} aria-hidden />
          </div>
        </div>
        {detail ? <div className="mt-3 text-xs text-muted">{detail}</div> : null}
      </div>
    </div>
  );
}
