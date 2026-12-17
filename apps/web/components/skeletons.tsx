export function PageSkeleton() {
  return (
    <div className="space-y-5 p-5 lg:p-8">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="glass-card p-4">
            <div className="skeleton h-4 w-24" />
            <div className="skeleton mt-4 h-8 w-32" />
          </div>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <div className="glass-card p-4">
          <div className="skeleton h-5 w-32" />
          <div className="mt-5 space-y-3">
            {Array.from({ length: 6 }).map((_, index) => <div key={index} className="skeleton h-10" />)}
          </div>
        </div>
        <div className="glass-card p-4">
          <div className="skeleton h-5 w-32" />
          <div className="mt-5 skeleton h-64" />
        </div>
      </div>
    </div>
  );
}
