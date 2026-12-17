import Link from "next/link";
import { FilePlus2, FileText } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Panel } from "@/components/panel";
import { getLeads } from "@/lib/api";
import { money, shortDate } from "@/lib/format";

export default async function ContractsPage() {
  const leads = await getLeads();
  const drafts = leads.flatMap((lead) =>
    (lead.contractDrafts ?? []).map((draft) => ({ ...draft, lead }))
  );

  return (
    <>
      <PageHeader eyebrow="Documents" title="Contracts" />
      <div className="space-y-5 p-5 lg:p-8">
        <div className="grid gap-3 md:grid-cols-3">
          <Panel>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Drafts</div>
                <div className="mt-1 text-2xl font-semibold text-ink">{drafts.length}</div>
              </div>
              <FileText className="text-brand" size={24} aria-hidden />
            </div>
          </Panel>
          <Panel>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Templates</div>
                <div className="mt-1 text-2xl font-semibold text-ink">2</div>
              </div>
              <FilePlus2 className="text-offer" size={24} aria-hidden />
            </div>
          </Panel>
          <Panel>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Pending Approval</div>
            <div className="mt-1 text-2xl font-semibold text-ink">{drafts.filter((draft) => draft.status === "DRAFT").length}</div>
          </Panel>
        </div>

        <Panel title="Draft History">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-3 py-2">Template</th>
                  <th className="px-3 py-2">Lead</th>
                  <th className="px-3 py-2">Property</th>
                  <th className="px-3 py-2">Purchase Price</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Created</th>
                </tr>
              </thead>
              <tbody>
                {drafts.map((draft) => (
                  <tr key={draft.id} className="border-t border-line">
                    <td className="px-3 py-3 font-semibold text-ink">{draft.template?.name ?? "Contract Draft"}</td>
                    <td className="px-3 py-3">
                      <Link href={`/leads/${draft.lead.id}`} className="font-medium text-brand hover:text-teal-800">
                        {draft.lead.owner.fullName}
                      </Link>
                    </td>
                    <td className="px-3 py-3 text-slate-600">{draft.propertyAddress ?? draft.lead.property.addressLine1}</td>
                    <td className="px-3 py-3">{money(draft.purchasePrice)}</td>
                    <td className="px-3 py-3 text-slate-600">{draft.status}</td>
                    <td className="px-3 py-3 text-slate-600">{shortDate(draft.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </>
  );
}
