"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { apiHeaders, apiUrl } from "@/lib/api-client";

export function NewLeadForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [suggestions, setSuggestions] = useState<Array<{ label: string; addressLine1?: string }>>([]);

  async function loadAddressSuggestions(query: string) {
    if (query.trim().length < 3) {
      setSuggestions([]);
      return;
    }

    const response = await fetch(`${apiUrl}/maps/autocomplete?query=${encodeURIComponent(query)}&limit=5`, {
      headers: apiHeaders()
    }).catch(() => null);
    if (!response?.ok) return;
    const body = await response.json().catch(() => null);
    setSuggestions(body?.data ?? []);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    const payload = {
      property: {
        addressLine1: form.get("addressLine1"),
        city: form.get("city"),
        state: form.get("state"),
        zip: form.get("zip"),
        beds: Number(form.get("beds") || 0) || undefined,
        baths: Number(form.get("baths") || 0) || undefined,
        squareFeet: Number(form.get("squareFeet") || 0) || undefined,
        estimatedValue: Number(form.get("estimatedValue") || 0) || undefined
      },
      owner: {
        fullName: form.get("ownerName"),
        mailingAddress: form.get("mailingAddress") || undefined,
        isAbsenteeOwner: form.get("isAbsenteeOwner") === "on"
      },
      contacts: [
        { type: "PHONE", value: form.get("phone"), label: "Mobile", isPrimary: true },
        { type: "EMAIL", value: form.get("email"), label: "Personal" }
      ].filter((contact) => contact.value),
      source: form.get("source") || "manual",
      priority: form.get("priority") || "MEDIUM",
      notes: form.get("notes") || undefined
    };

    try {
      const response = await fetch(`${apiUrl}/leads/manual`, {
        method: "POST",
        headers: apiHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(payload)
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body?.error?.message ?? "Unable to create lead");
      router.push(`/leads/${body.data.lead.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create lead");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-5 xl:grid-cols-[1fr_360px]">
      <div className="space-y-5">
        <fieldset className="glass-card p-4">
          <legend className="px-1 text-sm font-semibold text-ink">Property</legend>
          <div className="grid gap-3 md:grid-cols-2">
            <Field
              name="addressLine1"
              label="Address"
              required
              className="md:col-span-2"
              list="address-suggestions"
              onChange={(event) => loadAddressSuggestions(event.currentTarget.value)}
            />
            <datalist id="address-suggestions">
              {suggestions.map((suggestion) => (
                <option key={suggestion.label} value={suggestion.addressLine1 ?? suggestion.label}>
                  {suggestion.label}
                </option>
              ))}
            </datalist>
            <Field name="city" label="City" required />
            <Field name="state" label="State" defaultValue="OH" required />
            <Field name="zip" label="Zip" required />
            <Field name="estimatedValue" label="Estimated Value" type="number" />
            <Field name="beds" label="Beds" type="number" />
            <Field name="baths" label="Baths" type="number" step="0.5" />
            <Field name="squareFeet" label="Square Feet" type="number" />
          </div>
        </fieldset>

        <fieldset className="glass-card p-4">
          <legend className="px-1 text-sm font-semibold text-ink">Owner</legend>
          <div className="grid gap-3 md:grid-cols-2">
            <Field name="ownerName" label="Owner Name" required />
            <Field name="phone" label="Phone" />
            <Field name="email" label="Email" type="email" />
            <Field name="mailingAddress" label="Mailing Address" />
            <label className="field-surface flex h-10 items-center gap-2 px-3 text-sm text-muted">
              <input name="isAbsenteeOwner" type="checkbox" className="h-4 w-4 accent-brand" />
              Absentee owner
            </label>
          </div>
        </fieldset>
      </div>

      <aside className="space-y-5">
        <fieldset className="glass-card p-4">
          <legend className="px-1 text-sm font-semibold text-ink">Lead</legend>
          <div className="space-y-3">
            <Select name="priority" label="Priority" options={["LOW", "MEDIUM", "HIGH", "URGENT"]} defaultValue="MEDIUM" />
            <Select name="source" label="Source" options={["manual", "csv_import", "property_api", "driving_for_dollars"]} defaultValue="manual" />
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-muted">Notes</span>
              <textarea name="notes" rows={7} className="focus-ring field-surface w-full resize-none px-3 py-2" />
            </label>
          </div>
        </fieldset>
        {error ? <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div> : null}
        <button disabled={saving} className="focus-ring liquid-button inline-flex h-11 w-full items-center justify-center gap-2 px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60">
          <Save size={17} aria-hidden />
          {saving ? "Saving" : "Save Lead"}
        </button>
      </aside>
    </form>
  );
}

function Field({
  name,
  label,
  className,
  ...props
}: {
  name: string;
  label: string;
  className?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={className}>
      <span className="mb-1 block text-sm font-medium text-muted">{label}</span>
      <input name={name} className="focus-ring field-surface h-10 w-full px-3 text-sm" {...props} />
    </label>
  );
}

function Select({
  name,
  label,
  options,
  defaultValue
}: {
  name: string;
  label: string;
  options: string[];
  defaultValue: string;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-muted">{label}</span>
      <select name={name} defaultValue={defaultValue} className="focus-ring field-surface h-10 w-full px-3">
        {options.map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}
