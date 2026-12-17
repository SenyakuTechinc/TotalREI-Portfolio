"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Calculator, Check, Home, ListPlus, Phone, Sparkles } from "lucide-react";
import { apiHeaders, apiUrl } from "@/lib/api-client";
import { CallRecord, Contact, LeadStatus } from "@/lib/types";

const statuses: LeadStatus[] = [
  "NEW",
  "SKIP_TRACED",
  "CONTACTED",
  "INTERESTED",
  "APPOINTMENT_SET",
  "OFFER_MADE",
  "CONTRACT_SENT",
  "UNDER_CONTRACT",
  "CLOSED",
  "DEAD"
];

export function StatusUpdateForm({ leadId, currentStatus }: { leadId: string; currentStatus: LeadStatus }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = {
      status: form.get("status"),
      followUpTitle: form.get("followUpTitle") || undefined,
      followUpDueDate: form.get("followUpDueDate") || undefined
    };
    await mutate(`/leads/${leadId}/status`, "PATCH", payload, setMessage);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <select aria-label="Lead status" name="status" defaultValue={currentStatus} className="focus-ring field-surface h-10 w-full px-3 text-sm">
        {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
      </select>
      <input name="followUpTitle" className="focus-ring field-surface h-10 w-full px-3 text-sm" placeholder="Optional follow-up title" />
      <input name="followUpDueDate" type="datetime-local" className="focus-ring field-surface h-10 w-full px-3 text-sm" />
      <SubmitButton icon={<Check size={16} />} label="Update Status" />
      <Message value={message} />
    </form>
  );
}

export function MaoForm({ leadId }: { leadId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = {
      arv: Number(form.get("arv")),
      repairEstimate: Number(form.get("repairEstimate")),
      investorRulePercent: Number(form.get("investorRulePercent")),
      assignmentFee: Number(form.get("assignmentFee")),
      closingCosts: Number(form.get("closingCosts")),
      notes: form.get("notes") || undefined
    };
    await mutate(`/leads/${leadId}/mao`, "POST", payload, setMessage);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="grid gap-2">
      <Field name="arv" label="ARV" />
      <Field name="repairEstimate" label="Repairs" />
      <Field name="investorRulePercent" label="Investor Rule" defaultValue="70" />
      <Field name="assignmentFee" label="Assignment Fee" defaultValue="10000" />
      <Field name="closingCosts" label="Closing Costs" defaultValue="6000" />
      <SubmitButton icon={<Calculator size={16} />} label="Save MAO" />
      <Message value={message} />
    </form>
  );
}

export function CompForm({ leadId }: { leadId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const salePrice = Number(form.get("salePrice"));
    const squareFeet = Number(form.get("squareFeet"));
    const payload = {
      address: form.get("address"),
      city: form.get("city"),
      state: form.get("state"),
      zip: form.get("zip"),
      salePrice,
      squareFeet,
      distanceMiles: Number(form.get("distanceMiles") || 0) || undefined,
      pricePerSqft: salePrice && squareFeet ? salePrice / squareFeet : undefined,
      source: "manual"
    };
    await mutate(`/leads/${leadId}/comps`, "POST", payload, setMessage);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="grid gap-2 sm:grid-cols-2">
      <TextField name="address" label="Address" className="sm:col-span-2" />
      <TextField name="city" label="City" />
      <TextField name="state" label="State" defaultValue="OH" />
      <TextField name="zip" label="Zip" />
      <Field name="salePrice" label="Sale Price" />
      <Field name="squareFeet" label="Sq Ft" />
      <Field name="distanceMiles" label="Miles" step="0.1" />
      <div className="sm:col-span-2">
        <SubmitButton icon={<Home size={16} />} label="Add Comp" />
      </div>
      <div className="sm:col-span-2"><Message value={message} /></div>
    </form>
  );
}

export function CallActionForm({
  leadId,
  contacts,
  calls
}: {
  leadId: string;
  contacts: Contact[];
  calls: CallRecord[];
}) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const phoneContacts = contacts.filter((contact) => contact.type === "PHONE" && !contact.isDoNotCall);
  const latestCall = calls[0];

  async function startCall(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await mutate(
      `/leads/${leadId}/calls/start`,
      "POST",
      { contactId: form.get("contactId") || undefined },
      setMessage
    );
    router.refresh();
  }

  async function summarize(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const callId = form.get("callId");
    if (!callId) {
      setMessage("No call selected");
      return;
    }
    await mutate(
      `/leads/${leadId}/calls/${callId}/summary`,
      "POST",
      {
        notes: form.get("notes") || undefined,
        transcript: form.get("transcript") || undefined
      },
      setMessage
    );
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <form onSubmit={startCall} className="space-y-2">
        <select
          name="contactId"
          aria-label="Phone contact"
          disabled={!phoneContacts.length}
          className="focus-ring field-surface h-10 w-full px-3 text-sm disabled:opacity-60"
        >
          {phoneContacts.length ? phoneContacts.map((contact) => (
            <option key={contact.id} value={contact.id}>{contact.label ?? "Phone"} - {contact.value}</option>
          )) : <option>No callable phone</option>}
        </select>
        <SubmitButton icon={<Phone size={16} />} label="Start Call" disabled={!phoneContacts.length} />
      </form>

      <form onSubmit={summarize} className="space-y-2">
        <select
          name="callId"
          aria-label="Call record"
          defaultValue={latestCall?.id}
          disabled={!calls.length}
          className="focus-ring field-surface h-10 w-full px-3 text-sm disabled:opacity-60"
        >
          {calls.length ? calls.map((call) => (
            <option key={call.id} value={call.id}>{call.status} - {new Date(call.createdAt).toLocaleDateString()}</option>
          )) : <option>No calls</option>}
        </select>
        <textarea
          name="transcript"
          rows={4}
          className="focus-ring field-surface w-full resize-none px-3 py-2 text-sm"
          placeholder="Notes or transcript"
        />
        <SubmitButton icon={<Sparkles size={16} />} label="Draft AI Summary" disabled={!calls.length} />
      </form>
      <Message value={message} />
    </div>
  );
}

export function TaskForm({ leadId }: { leadId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = {
      title: form.get("title"),
      dueDate: form.get("dueDate"),
      priority: form.get("priority")
    };
    await mutate(`/leads/${leadId}/tasks`, "POST", payload, setMessage);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <input name="title" required className="focus-ring field-surface h-10 w-full px-3 text-sm" placeholder="Task title" />
      <input name="dueDate" required type="datetime-local" className="focus-ring field-surface h-10 w-full px-3 text-sm" />
      <select name="priority" defaultValue="MEDIUM" className="focus-ring field-surface h-10 w-full px-3 text-sm">
        {["LOW", "MEDIUM", "HIGH", "URGENT"].map((priority) => <option key={priority}>{priority}</option>)}
      </select>
      <SubmitButton icon={<ListPlus size={16} />} label="Add Task" />
      <Message value={message} />
    </form>
  );
}

async function mutate(path: string, method: string, payload: unknown, setMessage: (value: string | null) => void) {
  setMessage(null);
  const response = await fetch(`${apiUrl}${path}`, {
    method,
    headers: apiHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload)
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    setMessage(body?.error?.message ?? "Request failed");
    return;
  }
  setMessage("Saved");
}

function Field({ name, label, defaultValue, step }: { name: string; label: string; defaultValue?: string; step?: string }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-muted">{label}</span>
      <input name={name} required type="number" step={step} defaultValue={defaultValue} className="focus-ring field-surface h-10 w-full px-3" />
    </label>
  );
}

function TextField({ name, label, defaultValue, className }: { name: string; label: string; defaultValue?: string; className?: string }) {
  return (
    <label className={className}>
      <span className="mb-1 block text-sm font-medium text-muted">{label}</span>
      <input name={name} required defaultValue={defaultValue} className="focus-ring field-surface h-10 w-full px-3 text-sm" />
    </label>
  );
}

function SubmitButton({ icon, label, disabled }: { icon: React.ReactNode; label: string; disabled?: boolean }) {
  return (
    <button disabled={disabled} className="focus-ring liquid-button inline-flex h-9 w-full items-center justify-center gap-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60">
      {icon}
      {label}
    </button>
  );
}

function Message({ value }: { value: string | null }) {
  if (!value) return null;
  const ok = value === "Saved";
  return <div className={ok ? "text-xs font-semibold text-success" : "text-xs font-semibold text-danger"}>{value}</div>;
}
