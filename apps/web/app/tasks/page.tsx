import Link from "next/link";
import { CalendarCheck, CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Panel } from "@/components/panel";
import { StatusBadge } from "@/components/status-badge";
import { getTasks } from "@/lib/api";
import { shortDate } from "@/lib/format";

export default async function TasksPage() {
  const tasks = (await getTasks()).sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());

  return (
    <>
      <PageHeader eyebrow="Follow-up" title="Tasks" />
      <div className="space-y-5 p-5 lg:p-8">
        <div className="grid gap-3 md:grid-cols-3">
          <Panel>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Open</div>
                <div className="mt-1 text-2xl font-semibold text-ink">{tasks.filter((task) => task.status === "OPEN").length}</div>
              </div>
              <CalendarCheck className="text-brand" size={24} aria-hidden />
            </div>
          </Panel>
          <Panel>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Urgent</div>
                <div className="mt-1 text-2xl font-semibold text-ink">{tasks.filter((task) => task.priority === "URGENT").length}</div>
              </div>
              <CheckCircle2 className="text-offer" size={24} aria-hidden />
            </div>
          </Panel>
          <Panel>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Assigned</div>
            <div className="mt-1 text-2xl font-semibold text-ink">{new Set(tasks.map((task) => task.assignedUser?.name ?? task.lead?.assignedUser?.name)).size}</div>
          </Panel>
        </div>

        <Panel>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-3 py-2">Task</th>
                  <th className="px-3 py-2">Lead</th>
                  <th className="px-3 py-2">Due</th>
                  <th className="px-3 py-2">Priority</th>
                  <th className="px-3 py-2">Assigned</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => (
                  <tr key={task.id} className="border-t border-line">
                    <td className="px-3 py-3 font-semibold text-ink">{task.title}</td>
                    <td className="px-3 py-3">
                      <Link href={task.lead?.id ? `/leads/${task.lead.id}` : "/leads"} className="font-medium text-brand hover:text-teal-800">
                        {task.lead?.owner.fullName ?? "Lead"}
                      </Link>
                      <div className="text-xs text-slate-500">{task.lead?.property.addressLine1 ?? ""}</div>
                    </td>
                    <td className="px-3 py-3 text-slate-600">{shortDate(task.dueDate)}</td>
                    <td className="px-3 py-3"><StatusBadge value={task.priority} type="priority" /></td>
                    <td className="px-3 py-3 text-slate-600">{task.assignedUser?.name ?? task.lead?.assignedUser?.name ?? "Unassigned"}</td>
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
