export function PageHeader({
  eyebrow,
  title,
  action
}: {
  eyebrow?: string;
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="sticky top-0 z-30 flex flex-col gap-3 border-b border-line/70 bg-[color:var(--bg-elevated)] px-5 py-4 backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between lg:px-8">
      <div>
        {eyebrow ? <div className="text-xs font-semibold uppercase tracking-wide text-brand">{eyebrow}</div> : null}
        <h1 className="text-2xl font-semibold text-ink lg:text-3xl">{title}</h1>
      </div>
      {action}
    </div>
  );
}
