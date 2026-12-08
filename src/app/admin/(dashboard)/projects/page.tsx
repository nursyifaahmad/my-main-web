import { Suspense } from "react";
import { ProjectManager } from "@/components/admin/ProjectManager";
import { getAllProjects } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default function AdminProjectsPage() {
  const projects = getAllProjects();

  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Memuat data website...</div>}>
      <ProjectManager initialProjects={projects} />
    </Suspense>
  );
}
