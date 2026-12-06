import { LegalLayout } from "@/components/LegalLayout";
import { PartnerDashboard } from "@/components/PartnerDashboard";

export const metadata = { title: "Organisations dashboard", robots: { index: false, follow: false } };

export default function DashboardPage() {
  return (
    <LegalLayout
      title="Organisations dashboard"
      note="For the person who runs Cachet. Counts are monthly totals of visits people agreed to have counted. Enquiries are stored locked and are deleted after 12 months."
    >
      <PartnerDashboard />
    </LegalLayout>
  );
}
