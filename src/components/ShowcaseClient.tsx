"use client";

import {
  ArrowUpRight,
  Github,
  Globe,
  Instagram,
  Layers,
  Linkedin,
  Lock,
  Mail,
  MessageCircle,
  MousePointerClick,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { Project, ProjectStatus, SiteSettings } from "@/lib/types";
import { BrandLogo } from "./BrandLogo";
import { ProjectModal } from "./ProjectModal";
import { StatusBadge } from "./StatusBadge";
import { ThemeToggle } from "./ThemeToggle";

interface ShowcaseClientProps {
  initialProjects: Project[];
  settings: SiteSettings;
}

type StatusFilter = "all" | ProjectStatus;

function formatHost(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

export function ShowcaseClient({
  initialProjects,
  settings,
}: ShowcaseClientProps) {
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [selectedStatus, setSelectedStatus] = useState<StatusFilter>("all");
  const [activeProjectId, setActiveProjectId] = useState<number | null>(null);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? null,
    [projects, activeProjectId]
  );

  const categories = useMemo(() => {
    const unique = new Set<string>();
    projects.forEach((p) => {
      if (p.category) unique.add(p.category);
    });
    return ["Semua", ...Array.from(unique).sort((a, b) => a.localeCompare(b))];
  }, [projects]);

  const liveCount = useMemo(
    () => projects.filter((p) => p.status === "live").length,
    [projects]
  );

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((project) => {
      if (selectedCategory !== "Semua" && project.category !== selectedCategory) {
        return false;
      }
      if (selectedStatus !== "all" && project.status !== selectedStatus) {
        return false;
      }
      if (!q) return true;

      const haystack = [
        project.title,
        project.tagline,
        project.summary,
        project.category,
        project.url,
        ...project.tech_stack,
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [projects, searchQuery, selectedCategory, selectedStatus]);

  const trackEvent = (projectId: number, type: "visit" | "modal_open") => {
    // Optimistic update di UI
    setProjects((prev) =>
      prev.map((item) => {
        if (item.id !== projectId) return item;
        return {
          ...item,
          click_count: type === "visit" ? item.click_count + 1 : item.click_count,
          view_count:
            type === "modal_open" ? item.view_count + 1 : item.view_count,
        };
      })
    );

    const payload = JSON.stringify({ type });
    const endpoint = `/api/projects/${projectId}/click`;

    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      const blob = new Blob([payload], { type: "application/json" });
      navigator.sendBeacon(endpoint, blob);
    } else {
      fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }
  };

  const handleOpenProject = (project: Project) => {
    setActiveProjectId(project.id);
    trackEvent(project.id, "modal_open");
  };

  const handleVisitProject = (project: Project) => {
    trackEvent(project.id, "visit");
  };

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("Semua");
    setSelectedStatus("all");
  };

  const socialLinks = [
    settings.whatsapp_url
      ? { label: "WhatsApp", href: settings.whatsapp_url, icon: MessageCircle }
      : null,
    settings.contact_email
      ? {
          label: "Email",
          href: `mailto:${settings.contact_email}`,
          icon: Mail,
        }
      : null,
    settings.github_url
      ? { label: "GitHub", href: settings.github_url, icon: Github }
      : null,
    settings.instagram_url
      ? { label: "Instagram", href: settings.instagram_url, icon: Instagram }
      : null,
    settings.linkedin_url
      ? { label: "LinkedIn", href: settings.linkedin_url, icon: Linkedin }
      : null,
  ].filter(Boolean) as Array<{
    label: string;
    href: string;
    icon: typeof Github;
  }>;

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    selectedCategory !== "Semua" ||
    selectedStatus !== "all";

  return (
    <div className="flex min-h-screen flex-col">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/80 backdrop-blur-lg dark:border-slate-800/80 dark:bg-[#0B1120]/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="focus:outline-none">
            <BrandLogo
              name={settings.site_name}
              subtitle={settings.site_tagline}
            />
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3">
            <a
              href="#etalase"
              className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 sm:inline-flex dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white"
            >
              Etalase
            </a>
            <a
              href="#kontak"
              className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 sm:inline-flex dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white"
            >
              Kontak
            </a>
            <ThemeToggle />
            <Link
              href="/admin"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition-all hover:border-emerald-300 hover:bg-emerald-50/70 hover:text-emerald-700 dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:border-emerald-500/50 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Admin</span>
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero-mesh relative overflow-hidden border-b border-slate-200/70 dark:border-slate-800/80">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="max-w-3xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
              <span>an.my.id • Portal Etalase Karya</span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.12] dark:text-white">
              {settings.hero_title}
            </h1>

            {settings.hero_description && (
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
                {settings.hero_description}
              </p>
            )}

            {/* Quick Stats + Socials */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200/90 bg-white/90 px-4 py-2 text-sm shadow-xs dark:border-slate-800 dark:bg-slate-900/80">
                <Layers className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span className="font-bold text-slate-900 dark:text-white">
                  {projects.length}
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  Total Karya
                </span>
              </div>

              <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200/90 bg-white/90 px-4 py-2 text-sm shadow-xs dark:border-slate-800 dark:bg-slate-900/80">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span className="font-bold text-slate-900 dark:text-white">
                  {liveCount}
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  Aktif Live
                </span>
              </div>

              {socialLinks.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 sm:ml-2">
                  {socialLinks.map((item) => {
                    const Icon = item.icon;
                    return (
                      <a
                        key={item.label}
                        href={item.href}
                        target={
                          item.href.startsWith("mailto:") ? undefined : "_blank"
                        }
                        rel={
                          item.href.startsWith("mailto:")
                            ? undefined
                            : "noopener noreferrer"
                        }
                        className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200/90 bg-white/90 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-all hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300 dark:hover:border-emerald-500/50 dark:hover:text-emerald-300"
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {item.label}
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Showcase Area */}
      <main id="etalase" className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-12">
        {/* Search & Filter Toolbar */}
        <div className="mb-8 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {/* Search Input */}
            <div className="relative flex-1 sm:max-w-md">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama website, fitur, atau teknologi..."
                aria-label="Cari website"
                className="w-full rounded-2xl border border-slate-200/90 bg-white py-2.5 pr-9 pl-10 text-sm text-slate-900 shadow-xs transition-all placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Hapus pencarian"
                  className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Status Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200/90 bg-white p-1 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
              {(
                [
                  { value: "all", label: "Semua Status" },
                  { value: "live", label: "Live" },
                  { value: "beta", label: "Beta" },
                  { value: "maintenance", label: "Maintenance" },
                ] as const
              ).map((opt) => {
                const active = selectedStatus === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSelectedStatus(opt.value)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                      active
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Category Filter Chips + Result Count */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {categories.map((category) => {
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                      active
                        ? "bg-slate-900 text-white shadow-xs dark:bg-emerald-500 dark:text-slate-950"
                        : "border border-slate-200/90 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300 dark:hover:border-emerald-500/40 dark:hover:text-emerald-300"
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>
                Menampilkan{" "}
                <strong className="font-semibold text-slate-800 dark:text-slate-200">
                  {filteredProjects.length}
                </strong>{" "}
                dari {projects.length} website
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Cards Grid or Empty State */}
        {filteredProjects.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white/70 px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900/50">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
              <Search className="h-6 w-6" />
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Tidak ada website yang cocok
            </h2>
            <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
              {projects.length === 0
                ? "Belum ada website yang dipublikasikan. Tambahkan karya pertama Anda melalui Portal Admin."
                : "Coba ubah kata kunci pencarian atau reset filter kategori dan status."}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-500"
              >
                <RotateCcw className="h-4 w-4" />
                Tampilkan Semua Website
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredProjects.map((project) => {
              const showFallback =
                !project.thumbnail_url || Boolean(failedImages[project.id]);
              return (
                <article
                  key={project.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleOpenProject(project)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleOpenProject(project);
                    }
                  }}
                  aria-label={`Lihat ringkasan ${project.title}`}
                  className="group relative flex cursor-pointer flex-col overflow-hidden rounded-3xl border border-slate-200/85 bg-white shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-emerald-400/70 hover:shadow-xl hover:shadow-emerald-900/5 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 dark:border-slate-800 dark:bg-slate-900/85 dark:hover:border-emerald-500/50 dark:hover:shadow-emerald-950/40"
                >
                  {/* Thumbnail 16:10 */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-900">
                    {!showFallback ? (
                      <img
                        src={project.thumbnail_url}
                        alt={project.title}
                        loading="lazy"
                        onError={() =>
                          setFailedImages((prev) => ({
                            ...prev,
                            [project.id]: true,
                          }))
                        }
                        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-emerald-700 via-teal-700 to-slate-900 p-4 text-white">
                        <Globe className="mb-1.5 h-9 w-9 opacity-80" />
                        <span className="font-mono text-xs opacity-80">
                          {formatHost(project.url)}
                        </span>
                      </div>
                    )}

                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/45 via-transparent to-slate-950/15" />

                    {/* Status & Featured overlays */}
                    <div className="absolute top-3 right-3 left-3 flex items-center justify-between gap-2">
                      <span className="rounded-full bg-white/92 shadow-xs dark:bg-slate-900/88">
                        <StatusBadge status={project.status} />
                      </span>
                      {project.featured && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/92 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-xs backdrop-blur-md">
                          <Sparkles className="h-3 w-3" />
                          Unggulan
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="flex flex-1 flex-col p-5">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/12 dark:text-emerald-300">
                        {project.category}
                      </span>
                      <span className="truncate font-mono text-[11px] text-slate-400 dark:text-slate-500">
                        {formatHost(project.url)}
                      </span>
                    </div>

                    <h2 className="text-lg font-bold tracking-tight text-slate-900 transition-colors group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-400">
                      {project.title}
                    </h2>

                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {project.tagline || project.summary}
                    </p>

                    {/* Tech Stack Chips */}
                    {project.tech_stack.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {project.tech_stack.slice(0, 3).map((tech) => (
                          <span
                            key={tech}
                            className="rounded-md border border-slate-200/80 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-600 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-300"
                          >
                            {tech}
                          </span>
                        ))}
                        {project.tech_stack.length > 3 && (
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                            +{project.tech_stack.length - 3}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Card Footer */}
                    <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4 text-xs dark:border-slate-800/90">
                      <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                        <MousePointerClick className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>{project.click_count} kunjungan</span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 transition-transform group-hover:translate-x-0.5 dark:text-emerald-400">
                        Lihat Ringkasan
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer
        id="kontak"
        className="mt-8 border-t border-slate-200/80 bg-white/80 dark:border-slate-800/80 dark:bg-slate-950/60"
      >
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="space-y-2">
            <BrandLogo
              name={settings.site_name}
              subtitle={settings.site_tagline}
            />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {settings.footer_text}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {socialLinks.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.label}
                  href={item.href}
                  target={item.href.startsWith("mailto:") ? undefined : "_blank"}
                  rel={
                    item.href.startsWith("mailto:")
                      ? undefined
                      : "noopener noreferrer"
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-emerald-500/50 dark:hover:text-emerald-300"
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </a>
              );
            })}
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-emerald-500/50 dark:hover:text-emerald-300"
            >
              <Lock className="h-3.5 w-3.5" />
              Portal Admin
            </Link>
          </div>
        </div>
      </footer>

      {/* Project Summary Pop-up Modal */}
      <ProjectModal
        project={activeProject}
        onClose={() => setActiveProjectId(null)}
        onVisit={handleVisitProject}
      />
    </div>
  );
}
