import { ShowcaseClient } from "@/components/ShowcaseClient";
import { getPublishedProjects, getSiteSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const projects = getPublishedProjects();
  const settings = getSiteSettings();

  return <ShowcaseClient initialProjects={projects} settings={settings} />;
}
