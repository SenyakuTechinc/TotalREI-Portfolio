import { clsx } from "clsx";
import { MotionCard } from "./motion-kit";

export function LiquidCard({
  title,
  eyebrow,
  children,
  action,
  className,
  animated = true
}: {
  title?: string;
  eyebrow?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  animated?: boolean;
}) {
  const card = (
    <section className={clsx("glass-card min-w-0", className)}>
      {title || eyebrow || action ? (
        <div className="flex items-start justify-between gap-4 border-b border-line/70 px-4 py-3">
          <div>
            {eyebrow ? <div className="text-xs font-semibold uppercase tracking-wide text-brand">{eyebrow}</div> : null}
            {title ? <div className="text-sm font-semibold text-ink">{title}</div> : null}
          </div>
          {action}
        </div>
      ) : null}
      <div className="min-w-0 p-4">{children}</div>
    </section>
  );

  return animated ? <MotionCard>{card}</MotionCard> : card;
}
