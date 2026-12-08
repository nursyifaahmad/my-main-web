"use client";

import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  Loader2,
  MousePointerClick,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import type { Project, ProjectStatus } from "@/lib/types";
import { ProjectFormModal } from "./ProjectFormModal";

interface ProjectManagerProps {
  initialProjects: Project[];
}

export function ProjectManager({ initialProjects }: ProjectManagerProps) {
  const searchParams = useSearchParams();
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ProjectStatus>("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [deletingProject, setDeletingProject] = useState<Project | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (searchParams.get("new") === "1") {
      setEditingProject(null);
      setModalOpen(true);
    }
  }, [searchParams]);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 3200);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.url.toLowerCase().includes(q) ||
        p.tech_stack.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [projects, search, statusFilter]);

  const handleSaved = (saved: Project, isEdit: boolean) => {
    if (isEdit) {
      setProjects((prev) =>
        prev.map((item) => (item.id === saved.id ? saved : item))
      );
      showToast(`"${saved.title}" berhasil diperbarui.`);
    } else {
      setProjects((prev) => [saved, ...prev]);
      showToast(`"${saved.title}" berhasil ditambahkan ke etalase.`);
    }
  };

  const handleTogglePublish = async (project: Project) => {
    setBusyId(project.id);
    try {
      const res = await fetch(`/api/admin/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_published: !project.is_published }),
      });
      const data = (await res.json()) as { project?: Project };
      if (res.ok && data.project) {
        setProjects((prev) =>
          prev.map((item) => (item.id === project.id ? data.project! : item))
        );
        showToast(
          data.project.is_published
            ? `"${project.title}" kini tampil di halaman utama.`
            : `"${project.title}" disembunyikan sebagai draft.`
        );
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingProject) return;
    setBusyId(deletingProject.id);
    try {
      const res = await fetch(`/api/admin/projects/${deletingProject.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        const deletedTitle = deletingProject.title;
        setProjects((prev) =>
          prev.filter((item) => item.id !== deletingProject.id)
        );
        setDeletingProject(null);
        showToast(`"${deletedTitle}" berhasil dihapus.`);
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Kelola Etalase Website
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Tambah, ubah, atur publikasi, atau hapus kartu website yang tampil di an.my.id.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingProject(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 transition-all hover:from-emerald-500 hover:to-teal-500"
        >
          <Plus className="h-4 w-4" />
          Tambah Website
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul, kategori, atau URL..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-4 pl-10 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          {(
            [
              { value: "all", label: `Semua (${projects.length})` },
              { value: "live", label: "Live" },
              { value: "beta", label: "Beta" },
              { value: "maintenance", label: "Maintenance" },
            ] as const
          ).map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setStatusFilter(item.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === item.value
                  ? "bg-emerald-600 text-white"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* List / Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
        {filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Globe className="mx-auto mb-3 h-10 w-10 text-slate-300 dark:text-slate-700" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Tidak ada website yang ditemukan
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Coba ubah filter pencarian atau tambahkan data website baru.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200/80 bg-slate-50/90 text-xs font-semibold tracking-wide text-slate-500 uppercase dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Website</th>
                  <th className="px-4 py-3.5">Kategori & Status</th>
                  <th className="px-4 py-3.5 text-center">Urutan</th>
                  <th className="px-4 py-3.5">Statistik</th>
                  <th className="px-4 py-3.5 text-center">Publikasi</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filtered.map((project) => (
                  <tr
                    key={project.id}
                    className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/35"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3.5">
                        {project.thumbnail_url ? (
                          <img
                            src={project.thumbnail_url}
                            alt={project.title}
                            className="h-12 w-20 shrink-0 rounded-xl border border-slate-200/80 bg-slate-900 object-cover dark:border-slate-700"
                          />
                        ) : (
                          <div className="flex h-12 w-20 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-700 to-slate-900 text-white">
                            <Globe className="h-5 w-5 opacity-80" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate font-bold text-slate-900 dark:text-white">
                              {project.title}
                            </p>
                            {project.featured && (
                              <span
                                title="Unggulan"
                                className="inline-flex items-center rounded-md bg-emerald-500/15 p-1 text-emerald-600 dark:text-emerald-400"
                              >
                                <Sparkles className="h-3 w-3" />
                              </span>
                            )}
                          </div>
                          <a
                            href={project.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-0.5 inline-flex max-w-[240px] items-center gap-1 truncate font-mono text-xs text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400"
                          >
                            <span className="truncate">{project.url}</span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex flex-col items-start gap-1.5">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {project.category}
                        </span>
                        <StatusBadge status={project.status} />
                      </div>
                    </td>

                    <td className="px-4 py-4 text-center font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">
                      #{project.sort_order}
                    </td>

                    <td className="px-4 py-4">
                      <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                        <p className="inline-flex items-center gap-1.5">
                          <MousePointerClick className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                          <strong className="font-mono">{project.click_count}</strong>{" "}
                          klik
                        </p>
                        <p className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                          <Eye className="h-3.5 w-3.5" />
                          <span className="font-mono">{project.view_count}</span>{" "}
                          lihat
                        </p>
                      </div>
                    </td>

                    <td className="px-4 py-4 text-center">
                      <button
                        type="button"
                        disabled={busyId === project.id}
                        onClick={() => handleTogglePublish(project)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                          project.is_published
                            ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400"
                        }`}
                      >
                        {busyId === project.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : project.is_published ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" />
                        )}
                        {project.is_published ? "Tampil" : "Draft"}
                      </button>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProject(project);
                            setModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-emerald-500/50 dark:hover:text-emerald-300"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingProject(project)}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50/70 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300 dark:hover:bg-rose-950/60"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      <ProjectFormModal
        open={modalOpen}
        editingProject={editingProject}
        onClose={() => {
          setModalOpen(false);
          setEditingProject(null);
        }}
        onSaved={handleSaved}
      />

      {/* Delete Confirmation Modal */}
      {deletingProject && (
        <div
          className="animate-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="animate-modal-panel w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Hapus Website Ini?
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Website{" "}
              <strong className="font-semibold text-slate-900 dark:text-white">
                {deletingProject.title}
              </strong>{" "}
              beserta statistik kunjungannya akan dihapus permanen dari etalase.
            </p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeletingProject(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={busyId === deletingProject.id}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500 disabled:opacity-60"
              >
                {busyId === deletingProject.id && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                Ya, Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed right-5 bottom-5 z-50 flex items-center gap-2 rounded-2xl border border-emerald-500/30 bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-xl dark:bg-emerald-600">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 dark:text-white" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
