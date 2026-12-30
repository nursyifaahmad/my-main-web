"use client";

import {
  Check,
  Copy,
  Eye,
  ExternalLink,
  Globe,
  Monitor,
  MonitorSmartphone,
  MousePointerClick,
  Smartphone,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { Project } from "@/lib/types";
import {
  DeviceShowcasePreview,
  type DevicePreviewMode,
} from "./DeviceShowcasePreview";
import { StatusBadge } from "./StatusBadge";

interface ProjectModalProps {
  project: Project | null;
  onClose: () => void;
  onVisit: (project: Project) => void;
}

function formatDisplayUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return `${parsed.host}${parsed.pathname === "/" ? "" : parsed.pathname}`;
  } catch {
    return rawUrl;
  }
}

export function ProjectModal({ project, onClose, onVisit }: ProjectModalProps) {
  const [copied, setCopied] = useState(false);
  const [previewMode, setPreviewMode] = useState<DevicePreviewMode>("combined");

  useEffect(() => {
    setCopied(false);
    setPreviewMode("combined");
  }, [project?.id]);

  useEffect(() => {
    if (!project) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [project, onClose]);

  if (!project) return null;

  const paragraphs = project.summary
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(project.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Abaikan jika browser memblokir clipboard
    }
  };

  return (
    <div
      className="animate-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-modal-panel relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/40 dark:border-slate-700 dark:bg-[#0F172A]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Unified Device Mockup Preview Stage */}
        <div className="relative h-72 w-full shrink-0 overflow-hidden sm:h-80">
          <DeviceShowcasePreview
            desktopImage={project.thumbnail_url}
            mobileImage={project.mobile_thumbnail_url}
            title={project.title}
            url={project.url}
            mode={previewMode}
            variant="modal"
          />

          {/* Top badges & close */}
          <div className="absolute top-3.5 right-4 left-4 z-20 flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/92 px-2.5 py-1 text-xs font-semibold text-slate-800 shadow-xs backdrop-blur-md dark:bg-slate-900/88 dark:text-slate-100">
                {project.category}
              </span>
              <span className="rounded-full bg-white/92 shadow-xs dark:bg-slate-900/88">
                <StatusBadge status={project.status} size="md" />
              </span>
              {project.featured && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/95 px-2.5 py-1 text-xs font-semibold text-white shadow-xs">
                  <Sparkles className="h-3 w-3" />
                  Unggulan
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup ringkasan"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-950/60 text-white backdrop-blur-md transition-colors hover:bg-slate-950/85 focus:outline-none focus:ring-2 focus:ring-emerald-400"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Floating View Mode Switcher */}
          <div className="absolute bottom-2.5 left-1/2 z-20 -translate-x-1/2">
            <div className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-slate-950/75 p-1 text-[11px] font-semibold text-slate-200 shadow-lg backdrop-blur-md">
              {(
                [
                  { id: "combined", label: "Gabungan", icon: MonitorSmartphone },
                  { id: "desktop", label: "Website", icon: Monitor },
                  { id: "mobile", label: "Smartphone", icon: Smartphone },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = previewMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPreviewMode(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 transition-all ${
                      active
                        ? "bg-emerald-500 text-slate-950 shadow-xs"
                        : "text-slate-200 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 sm:py-5">
          {/* Title & Hostname */}
          <div className="mb-4">
            <h2
              id="project-modal-title"
              className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white"
            >
              {project.title}
            </h2>
            <p className="mt-1 flex items-center gap-1.5 font-mono text-xs text-emerald-700 dark:text-emerald-400">
              <Globe className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{formatDisplayUrl(project.url)}</span>
            </p>
          </div>

          {project.tagline && (
            <p className="mb-4 rounded-2xl border border-emerald-500/20 bg-emerald-50/70 px-4 py-3 text-sm font-medium text-emerald-900 dark:border-emerald-500/25 dark:bg-emerald-950/35 dark:text-emerald-200">
              {project.tagline}
            </p>
          )}

          <div className="space-y-2.5">
            <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
              Ringkasan Website
            </h3>
            <div className="space-y-2.5 text-sm leading-relaxed text-slate-600 sm:text-[15px] dark:text-slate-300">
              {paragraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          </div>

          {project.tech_stack.length > 0 && (
            <div className="mt-5">
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                <Tag className="h-3.5 w-3.5" />
                Teknologi & Fitur
              </h3>
              <div className="flex flex-wrap gap-2">
                {project.tech_stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-lg border border-slate-200 bg-slate-100/80 px-2.5 py-1 font-mono text-xs font-medium text-slate-700 dark:border-slate-700/80 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Mini stats */}
          <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-slate-200/80 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <MousePointerClick className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <strong className="font-semibold text-slate-700 dark:text-slate-200">
                {project.click_count}
              </strong>{" "}
              kali dikunjungi
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Eye className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
              <strong className="font-semibold text-slate-700 dark:text-slate-200">
                {project.view_count}
              </strong>{" "}
              kali dilihat
            </span>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="flex flex-col-reverse gap-2.5 border-t border-slate-200/80 bg-slate-50/90 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-emerald-300 hover:text-emerald-700 sm:flex-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-emerald-500/50 dark:hover:text-emerald-300"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Link Disalin
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Salin Link
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 sm:flex-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              Tutup
            </button>
          </div>

          <a
            href={project.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onVisit(project)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-emerald-600/25 transition-all hover:from-emerald-500 hover:to-teal-500 hover:shadow-lg hover:shadow-emerald-600/30 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900"
          >
            Kunjungi Website
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>
    </div>
  );
}
