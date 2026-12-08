"use client";

import {
  Check,
  Copy,
  Eye,
  ExternalLink,
  Globe,
  MousePointerClick,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { Project } from "@/lib/types";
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
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setCopied(false);
    setImgError(false);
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
        className="animate-modal-panel relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/40 dark:border-slate-700 dark:bg-[#0F172A]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Preview Header */}
        <div className="relative h-48 w-full shrink-0 overflow-hidden bg-slate-900 sm:h-56">
          {project.thumbnail_url && !imgError ? (
            <img
              src={project.thumbnail_url}
              alt={project.title}
              onError={() => setImgError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-emerald-700 via-teal-700 to-slate-900 text-white">
              <Globe className="mb-2 h-12 w-12 opacity-80" />
              <span className="text-sm font-medium opacity-80">
                {formatDisplayUrl(project.url)}
              </span>
            </div>
          )}

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />

          {/* Top badges & close */}
          <div className="absolute top-4 right-4 left-4 flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-800 shadow-xs backdrop-blur-md dark:bg-slate-900/85 dark:text-slate-100">
                {project.category}
              </span>
              <span className="rounded-full bg-white/90 shadow-xs dark:bg-slate-900/85">
                <StatusBadge status={project.status} size="md" />
              </span>
              {project.featured && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2.5 py-1 text-xs font-semibold text-white shadow-xs">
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

          {/* Bottom title over preview */}
          <div className="absolute right-5 bottom-4 left-5">
            <h2
              id="project-modal-title"
              className="text-xl font-bold tracking-tight text-white drop-shadow-xs sm:text-2xl"
            >
              {project.title}
            </h2>
            <p className="mt-1 flex items-center gap-1.5 font-mono text-xs text-emerald-200/95">
              <Globe className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{formatDisplayUrl(project.url)}</span>
            </p>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 sm:py-6">
          {project.tagline && (
            <p className="mb-4 rounded-2xl border border-emerald-500/20 bg-emerald-50/70 px-4 py-3 text-sm font-medium text-emerald-900 dark:border-emerald-500/25 dark:bg-emerald-950/35 dark:text-emerald-200">
              {project.tagline}
            </p>
          )}

          <div className="space-y-3">
            <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
              Ringkasan Website
            </h3>
            <div className="space-y-3 text-sm leading-relaxed text-slate-600 sm:text-[15px] dark:text-slate-300">
              {paragraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          </div>

          {project.tech_stack.length > 0 && (
            <div className="mt-6">
              <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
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
          <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-slate-200/80 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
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
