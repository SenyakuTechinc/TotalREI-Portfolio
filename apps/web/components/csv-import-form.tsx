"use client";

import { FormEvent, useState } from "react";
import { Upload } from "lucide-react";
import { apiHeaders, apiUrl } from "@/lib/api-client";

type ImportSummary = {
  totalRows: number;
  createdLeads: number;
  duplicateRows: number;
  skippedRows: number;
  errors: Array<{ row: number; message: string }>;
};

export function CsvImportForm() {
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setSummary(null);

    const body = new FormData(event.currentTarget);
    const response = await fetch(`${apiUrl}/leads/import/csv`, {
      method: "POST",
      headers: apiHeaders(),
      body
    });
    const payload = await response.json().catch(() => null);
    setLoading(false);

    if (!response.ok) {
      setError(payload?.error?.message ?? "Import failed");
      return;
    }

    setSummary(payload.data);
  }

  return (
    <form onSubmit={submit} className="glass-card space-y-4 p-4">
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-muted">CSV File</span>
        <input name="file" required type="file" accept=".csv,text/csv" className="focus-ring field-surface w-full px-3 py-2 text-sm" />
      </label>
      <button disabled={loading} className="focus-ring liquid-button inline-flex h-10 items-center gap-2 px-3 text-sm font-semibold disabled:opacity-60">
        <Upload size={17} aria-hidden />
        {loading ? "Importing" : "Import CSV"}
      </button>
      {error ? <div className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">{error}</div> : null}
      {summary ? (
        <div className="grid gap-3 rounded-md border border-line/70 bg-field/70 p-3 text-sm sm:grid-cols-4">
          <Summary label="Rows" value={summary.totalRows} />
          <Summary label="Created" value={summary.createdLeads} />
          <Summary label="Duplicates" value={summary.duplicateRows} />
          <Summary label="Skipped" value={summary.skippedRows} />
          {summary.errors.length ? (
            <div className="sm:col-span-4">
              <div className="font-semibold text-ink">Validation Errors</div>
              <ul className="mt-1 space-y-1 text-danger">
                {summary.errors.slice(0, 8).map((item) => (
                  <li key={`${item.row}-${item.message}`}>Row {item.row}: {item.message}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}

function Summary({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</div>
      <div className="mt-1 text-xl font-semibold text-ink">{value}</div>
    </div>
  );
}
