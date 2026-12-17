import { CsvImportForm } from "@/components/csv-import-form";
import { PageTransition } from "@/components/motion-kit";
import { PageHeader } from "@/components/page-header";

export default function LeadImportPage() {
  return (
    <>
      <PageHeader eyebrow="Lead Intake" title="CSV Import" />
      <PageTransition>
        <div className="max-w-3xl p-5 lg:p-8">
          <CsvImportForm />
        </div>
      </PageTransition>
    </>
  );
}
