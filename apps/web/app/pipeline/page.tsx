import { PageTransition } from "@/components/motion-kit";
import { PageHeader } from "@/components/page-header";
import { PipelineBoard } from "@/components/pipeline-board";
import { getLeads } from "@/lib/api";

export default async function PipelinePage() {
  const leads = await getLeads();

  return (
    <>
      <PageHeader eyebrow="Workflow" title="Pipeline Kanban" />
      <PageTransition>
        <PipelineBoard leads={leads} />
      </PageTransition>
    </>
  );
}
