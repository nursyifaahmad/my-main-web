import { SettingsForm } from "@/components/admin/SettingsForm";
import { getAiSettingsPublic } from "@/lib/ai-settings";
import { getSiteSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default function AdminSettingsPage() {
  const settings = getSiteSettings();
  const aiSettings = getAiSettingsPublic();
  return (
    <SettingsForm
      initialSettings={settings}
      initialAiSettings={aiSettings}
    />
  );
}
