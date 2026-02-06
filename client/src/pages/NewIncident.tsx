import { Layout } from "@/components/Layout";
import { IncidentForm } from "@/components/IncidentForm";

export default function NewIncident() {
  return (
    <Layout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-display font-bold">New Incident Report</h1>
          <p className="text-muted-foreground">Submit a new incident record for administrative review.</p>
        </div>
        <IncidentForm />
      </div>
    </Layout>
  );
}
