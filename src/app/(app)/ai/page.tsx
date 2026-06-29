import { PageHeader } from "@/components/dashboard/page-header";
import { CampaignGenerator } from "@/components/ai/campaign-generator";

export default function AIPage() {
  return (
    <div className="space-y-6">
      <PageHeader titleKey="ai.title" subtitleKey="ai.subtitle" />
      <CampaignGenerator />
    </div>
  );
}
