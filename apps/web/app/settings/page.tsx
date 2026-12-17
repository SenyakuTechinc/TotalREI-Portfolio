import { KeyRound, ShieldCheck, SlidersHorizontal, UsersRound } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Panel } from "@/components/panel";

export default function SettingsPage() {
  return (
    <>
      <PageHeader eyebrow="Administration" title="Settings" />
      <div className="grid gap-5 p-5 lg:grid-cols-2 lg:p-8">
        <Panel title="Team Roles">
          <div className="space-y-3">
            {[
              ["Admin", "Import leads, edit leads, generate contracts, manage users"],
              ["Manager", "Import leads, edit leads, generate contracts, view analytics"],
              ["Acquisition Rep", "Edit assigned leads, call sellers, calculate offers"],
              ["Viewer", "Read-only analytics and masked lead data"]
            ].map(([role, access]) => (
              <div key={role} className="flex gap-3 rounded-md border border-line px-3 py-2 text-sm">
                <UsersRound className="mt-0.5 shrink-0 text-brand" size={17} aria-hidden />
                <div>
                  <div className="font-semibold text-ink">{role}</div>
                  <div className="text-slate-600">{access}</div>
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Lead Scoring">
          <div className="space-y-4">
            {[
              ["Motivation", 25],
              ["Equity", 25],
              ["Distress", 20],
              ["Contactability", 15],
              ["Deal Potential", 15]
            ].map(([label, value]) => (
              <div key={label} className="text-sm">
                <div className="mb-1 flex items-center justify-between">
                  <span className="font-medium text-slate-700">{label}</span>
                  <span className="text-slate-500">{value}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${value}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Integrations">
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ["Clerk", "Auth"],
              ["Twilio", "Calling"],
              ["OpenAI", "AI summaries"],
              ["S3", "Storage"],
              ["Google Maps", "Maps"],
              ["Property Provider", "Data enrichment"]
            ].map(([name, area]) => (
              <div key={name} className="rounded-md border border-line px-3 py-2 text-sm">
                <div className="flex items-center gap-2 font-semibold text-ink"><KeyRound size={15} aria-hidden />{name}</div>
                <div className="mt-1 text-xs text-slate-500">{area}</div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Compliance">
          <div className="space-y-3">
            {[
              "DNC checks",
              "Call recording consent",
              "SMS opt-in and opt-out",
              "Wholesale disclosure",
              "AI voice disclosure",
              "Contract disclosure"
            ].map((item) => (
              <div key={item} className="flex items-center gap-3 rounded-md border border-line px-3 py-2 text-sm">
                <ShieldCheck className="text-emerald-700" size={17} aria-hidden />
                <span className="font-medium text-slate-700">{item}</span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="API Controls" className="lg:col-span-2">
          <div className="grid gap-3 md:grid-cols-3">
            {["Lead CRUD", "CSV imports", "MAO calculations", "Contract drafts", "Analytics", "Audit logs"].map((item) => (
              <div key={item} className="flex items-center gap-3 rounded-md border border-line px-3 py-2 text-sm">
                <SlidersHorizontal className="text-signal" size={17} aria-hidden />
                <span className="font-semibold text-ink">{item}</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </>
  );
}
