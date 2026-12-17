import { clsx } from "clsx";

export function Panel({
  title,
  children,
  className
}: {
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={clsx("glass-card min-w-0", className)}>
      {title ? <div className="border-b border-line/70 px-4 py-3 text-sm font-semibold text-ink">{title}</div> : null}
      <div className="min-w-0 p-4">{children}</div>
    </section>
  );
}
