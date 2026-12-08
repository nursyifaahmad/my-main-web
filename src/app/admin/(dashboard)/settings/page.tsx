import { SettingsForm } from "@/components/admin/SettingsForm";
import { getSiteSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default function AdminSettingsPage() {
  const settings = getSiteSettings();
  return <SettingsForm initialSettings={settings} />;
}
