import { PageHeader } from "@/components/page-header";
import { NewLeadForm } from "@/components/new-lead-form";
import { PageTransition } from "@/components/motion-kit";

export default function NewLeadPage() {
  return (
    <>
      <PageHeader eyebrow="Lead Intake" title="New Lead" />
      <PageTransition>
        <div className="p-5 lg:p-8">
          <NewLeadForm />
        </div>
      </PageTransition>
    </>
  );
}
