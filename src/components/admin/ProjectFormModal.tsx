"use client";

import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ImagePlus,
  Link2,
  Loader2,
  Monitor,
  Plus,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { DeviceShowcasePreview } from "@/components/DeviceShowcasePreview";
import type {
  Project,
  ProjectStatus,
  WebsiteAnalysisResult,
} from "@/lib/types";

interface ProjectFormModalProps {
  open: boolean;
  editingProject: Project | null;
  onClose: () => void;
  onSaved: (project: Project, isEdit: boolean) => void;
}

const SUGGESTED_CATEGORIES = [
  "Web App",
  "Sistem Informasi",
  "E-Commerce",
  "Company Profile",
  "Edukasi",
  "Tools",
  "Portofolio",
];

export function ProjectFormModal({
  open,
  editingProject,
  onClose,
  onSaved,
}: ProjectFormModalProps) {
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [tagline, setTagline] = useState("");
  const [summary, setSummary] = useState("");
  const [category, setCategory] = useState("Web App");
  const [status, setStatus] = useState<ProjectStatus>("live");

  const [thumbnailMode, setThumbnailMode] = useState<"upload" | "url">("upload");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [mobileThumbnailMode, setMobileThumbnailMode] = useState<
    "upload" | "url"
  >("upload");
  const [mobileThumbnailUrl, setMobileThumbnailUrl] = useState("");

  const [techStack, setTechStack] = useState<string[]>([]);
  const [techInput, setTechInput] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [featured, setFeatured] = useState(false);
  const [isPublished, setIsPublished] = useState(true);

  const [analyzing, setAnalyzing] = useState(false);
  const [capturingShots, setCapturingShots] = useState(false);
  const [aiFeedback, setAiFeedback] = useState<{
    usedAi: boolean;
    providerLabel: string;
    model: string;
    thumbnailSource: "og_image" | "screenshot" | "none";
    mobileThumbnailSource: "screenshot" | "none";
    warnings: string[];
  } | null>(null);
  const [shotNote, setShotNote] = useState<string | null>(null);

  const [uploadingDesktop, setUploadingDesktop] = useState(false);
  const [uploadingMobile, setUploadingMobile] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const desktopFileInputRef = useRef<HTMLInputElement | null>(null);
  const mobileFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setTechInput("");
    setAnalyzing(false);
    setCapturingShots(false);
    setAiFeedback(null);
    setShotNote(null);

    if (editingProject) {
      setTitle(editingProject.title);
      setUrl(editingProject.url);
      setTagline(editingProject.tagline);
      setSummary(editingProject.summary);
      setCategory(editingProject.category);
      setStatus(editingProject.status);
      setThumbnailUrl(editingProject.thumbnail_url);
      setThumbnailMode(
        editingProject.thumbnail_url.startsWith("http") ? "url" : "upload"
      );
      setMobileThumbnailUrl(editingProject.mobile_thumbnail_url || "");
      setMobileThumbnailMode(
        (editingProject.mobile_thumbnail_url || "").startsWith("http")
          ? "url"
          : "upload"
      );
      setTechStack(editingProject.tech_stack);
      setSortOrder(editingProject.sort_order);
      setFeatured(editingProject.featured);
      setIsPublished(editingProject.is_published);
    } else {
      setTitle("");
      setUrl("https://");
      setTagline("");
      setSummary("");
      setCategory("Web App");
      setStatus("live");
      setThumbnailUrl("");
      setThumbnailMode("upload");
      setMobileThumbnailUrl("");
      setMobileThumbnailMode("upload");
      setTechStack([]);
      setSortOrder(0);
      setFeatured(false);
      setIsPublished(true);
    }
  }, [open, editingProject]);

  if (!open) return null;

  const handleAnalyzeWithAi = async () => {
    const trimmedUrl = url.trim();
    if (!trimmedUrl || trimmedUrl === "https://" || trimmedUrl === "http://") {
      setError(
        "Masukkan atau tempel URL website terlebih dahulu sebelum analisis AI."
      );
      return;
    }

    setError(null);
    setAiFeedback(null);
    setShotNote(null);
    setAnalyzing(true);

    try {
      const res = await fetch("/api/admin/projects/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmedUrl }),
      });

      const data = (await res.json()) as {
        result?: WebsiteAnalysisResult;
        error?: string;
      };

      if (!res.ok || !data.result) {
        setError(
          data.error ||
            "Gagal menganalisis website. Pastikan URL valid dan dapat diakses."
        );
        return;
      }

      const analyzed = data.result;
      setTitle(analyzed.title);
      setUrl(analyzed.url);
      setTagline(analyzed.tagline);
      setSummary(analyzed.summary);
      setCategory(analyzed.category);
      setStatus(analyzed.status);
      setTechStack(analyzed.tech_stack);
      setTechInput("");

      if (analyzed.thumbnail_url) {
        setThumbnailUrl(analyzed.thumbnail_url);
        setThumbnailMode(
          analyzed.thumbnail_url.startsWith("http") ? "url" : "upload"
        );
      }

      if (analyzed.mobile_thumbnail_url) {
        setMobileThumbnailUrl(analyzed.mobile_thumbnail_url);
        setMobileThumbnailMode(
          analyzed.mobile_thumbnail_url.startsWith("http") ? "url" : "upload"
        );
      }

      if (!editingProject) {
        setSortOrder(analyzed.sort_order);
        setFeatured(analyzed.featured);
        setIsPublished(analyzed.is_published);
      }

      setAiFeedback({
        usedAi: analyzed.meta.used_ai,
        providerLabel: analyzed.meta.provider_label,
        model: analyzed.meta.model,
        thumbnailSource: analyzed.meta.thumbnail_source,
        mobileThumbnailSource: analyzed.meta.mobile_thumbnail_source,
        warnings: analyzed.meta.warnings,
      });
    } catch {
      setError("Gagal terhubung ke server saat menganalisis website.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCaptureScreenshotsOnly = async () => {
    const trimmedUrl = url.trim();
    if (!trimmedUrl || trimmedUrl === "https://" || trimmedUrl === "http://") {
      setError(
        "Masukkan URL website terlebih dahulu untuk mengambil screenshot Desktop & Smartphone."
      );
      return;
    }

    setError(null);
    setShotNote(null);
    setCapturingShots(true);

    try {
      const res = await fetch("/api/admin/projects/screenshots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmedUrl }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        thumbnail_url?: string;
        mobile_thumbnail_url?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setError(data.error || "Gagal mengambil screenshot Desktop & HP.");
        return;
      }

      const capturedParts: string[] = [];
      if (data.thumbnail_url) {
        setThumbnailUrl(data.thumbnail_url);
        setThumbnailMode("upload");
        capturedParts.push("Desktop");
      }
      if (data.mobile_thumbnail_url) {
        setMobileThumbnailUrl(data.mobile_thumbnail_url);
        setMobileThumbnailMode("upload");
        capturedParts.push("Smartphone");
      }

      setShotNote(
        capturedParts.length > 0
          ? `Screenshot versi ${capturedParts.join(" & ")} berhasil diambil!`
          : "Screenshot belum berhasil diambil; silakan coba lagi atau unggah manual."
      );
    } catch {
      setError("Gagal terhubung ke server saat mengambil screenshot.");
    } finally {
      setCapturingShots(false);
    }
  };

  const addTechTag = (raw: string) => {
    const items = raw
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    if (items.length === 0) return;

    setTechStack((prev) => {
      const next = [...prev];
      for (const item of items) {
        if (!next.includes(item) && next.length < 12) {
          next.push(item);
        }
      }
      return next;
    });
    setTechInput("");
  };

  const removeTechTag = (tag: string) => {
    setTechStack((prev) => prev.filter((t) => t !== tag));
  };

  const handleFileUpload = async (
    file: File | null | undefined,
    target: "desktop" | "mobile"
  ) => {
    if (!file) return;
    setError(null);
    if (target === "desktop") setUploadingDesktop(true);
    else setUploadingMobile(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });

      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error || "Gagal mengunggah gambar thumbnail");
        return;
      }

      if (target === "desktop") {
        setThumbnailUrl(data.url);
      } else {
        setMobileThumbnailUrl(data.url);
      }
    } catch {
      setError("Terjadi kesalahan saat mengunggah file gambar");
    } finally {
      if (target === "desktop") {
        setUploadingDesktop(false);
        if (desktopFileInputRef.current) desktopFileInputRef.current.value = "";
      } else {
        setUploadingMobile(false);
        if (mobileFileInputRef.current) mobileFileInputRef.current.value = "";
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const finalTech = [...techStack];
    if (techInput.trim()) {
      for (const piece of techInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)) {
        if (!finalTech.includes(piece) && finalTech.length < 12) {
          finalTech.push(piece);
        }
      }
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        url: url.trim(),
        tagline: tagline.trim(),
        summary: summary.trim(),
        category: category.trim() || "Web App",
        status,
        thumbnail_url: thumbnailUrl.trim(),
        mobile_thumbnail_url: mobileThumbnailUrl.trim(),
        tech_stack: finalTech,
        sort_order: Number(sortOrder) || 0,
        featured,
        is_published: isPublished,
      };

      const isEdit = Boolean(editingProject);
      const endpoint = editingProject
        ? `/api/admin/projects/${editingProject.id}`
        : "/api/admin/projects";

      const res = await fetch(endpoint, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { project?: Project; error?: string };
      if (!res.ok || !data.project) {
        setError(data.error || "Gagal menyimpan data website");
        setSaving(false);
        return;
      }

      onSaved(data.project, isEdit);
      onClose();
    } catch {
      setError("Gagal menghubungi server saat menyimpan data");
    } finally {
      setSaving(false);
    }
  };

  const buildThumbnailSummary = () => {
    if (!aiFeedback) return "";
    const parts: string[] = [];
    if (aiFeedback.thumbnailSource === "screenshot") parts.push("Desktop");
    else if (aiFeedback.thumbnailSource === "og_image")
      parts.push("Desktop (og:image)");
    if (aiFeedback.mobileThumbnailSource === "screenshot")
      parts.push("Smartphone");
    return parts.length > 0
      ? `Screenshot ${parts.join(" & ")} berhasil diambil`
      : "Thumbnail belum terisi otomatis";
  };

  const busy =
    saving || uploadingDesktop || uploadingMobile || analyzing || capturingShots;

  return (
    <div
      className="animate-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-form-title"
    >
      <div className="animate-modal-panel flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2
              id="project-form-title"
              className="text-lg font-bold text-slate-900 dark:text-white"
            >
              {editingProject ? "Edit Data Website" : "Tambah Website Baru"}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Data ini akan tampil pada etalase utama Nursyifa Project.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form"
            className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <form
          id="project-crud-form"
          onSubmit={handleSubmit}
          className="flex-1 space-y-5 overflow-y-auto px-6 py-5"
        >
          {/* AI Auto-Fill Card */}
          <div className="rounded-2xl border border-emerald-200/90 bg-gradient-to-br from-emerald-50/90 via-teal-50/50 to-white p-4 shadow-xs dark:border-emerald-500/30 dark:from-emerald-950/40 dark:via-teal-950/20 dark:to-slate-900">
            <div className="mb-2.5 flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-xs">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  Isi Otomatis dengan AI
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  Tempel link website, lalu klik tombol untuk mengisi form + screenshot Desktop &amp; Smartphone otomatis.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="pf-ai-url"
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (!analyzing && !capturingShots) {
                      void handleAnalyzeWithAi();
                    }
                  }
                }}
                placeholder="Tempel link website, misal: https://app.an.my.id"
                disabled={analyzing || capturingShots}
                className="flex-1 rounded-xl border border-emerald-200 bg-white px-3.5 py-2.5 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-60 dark:border-emerald-500/30 dark:bg-slate-950/80 dark:text-white"
              />
              <button
                type="button"
                onClick={handleAnalyzeWithAi}
                disabled={busy}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-emerald-600/20 transition-all hover:from-emerald-500 hover:to-teal-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Menganalisis...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    {editingProject ? "Analisis Ulang AI" : "Analisis dengan AI"}
                  </>
                )}
              </button>
            </div>

            {analyzing && (
              <p className="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                <Loader2 className="h-3 w-3 animate-spin" />
                Membaca konten halaman, mengambil screenshot Desktop &amp; Smartphone, lalu menyusun ringkasan AI...
              </p>
            )}

            {aiFeedback && (
              <div
                className={`mt-3 rounded-xl px-3.5 py-2.5 text-xs ${
                  aiFeedback.usedAi
                    ? "border border-emerald-200 bg-emerald-50/90 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-950/50 dark:text-emerald-200"
                    : "border border-amber-200 bg-amber-50/90 text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200"
                }`}
              >
                <div className="flex items-start gap-2">
                  {aiFeedback.usedAi ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  )}
                  <div className="space-y-1">
                    <p className="font-semibold">
                      {aiFeedback.usedAi
                        ? `Form diisi otomatis oleh ${aiFeedback.providerLabel} (${aiFeedback.model}) · ${buildThumbnailSummary()}.`
                        : `Form diisi dari metadata website · ${buildThumbnailSummary()}.`}
                    </p>
                    {aiFeedback.warnings.map((warning, idx) => (
                      <p key={idx} className="opacity-90">
                        {warning}
                      </p>
                    ))}
                    {!aiFeedback.usedAi && (
                      <Link
                        href="/admin/settings#konfigurasi-ai"
                        onClick={onClose}
                        className="inline-flex items-center gap-1 font-bold underline hover:opacity-80"
                      >
                        Atur API Key AI di Pengaturan →
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300"
            >
              {error}
            </div>
          )}

          {/* Title & URL */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="pf-title"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Nama Website <span className="text-rose-500">*</span>
              </label>
              <input
                id="pf-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: SIM Klinik Nursyifa"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-900"
              />
            </div>

            <div>
              <label
                htmlFor="pf-url"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                URL Website <span className="text-rose-500">*</span>
              </label>
              <input
                id="pf-url"
                type="url"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://app.an.my.id"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-900"
              />
            </div>
          </div>

          {/* Tagline */}
          <div>
            <label
              htmlFor="pf-tagline"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Deskripsi Singkat Kartu (Tagline)
            </label>
            <input
              id="pf-tagline"
              type="text"
              maxLength={200}
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="1 kalimat ringkas yang muncul di kartu etalase..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-900"
            />
          </div>

          {/* Summary */}
          <div>
            <label
              htmlFor="pf-summary"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Ringkasan Lengkap (Tampil di Pop-up) <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="pf-summary"
              required
              rows={4}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Jelaskan kegunaan website, fitur unggulan, dan informasi penting bagi pengunjung..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-900"
            />
          </div>

          {/* Dual Thumbnail Section (Website Desktop + Smartphone Mobile) + Live Preview */}
          <div className="space-y-4 rounded-2xl border border-slate-200/90 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/50">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Visual Thumbnail (Website &amp; Smartphone)
                </span>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Keduanya otomatis ditampilkan dalam frame seragam bertema Nursyifa Project.
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleCaptureScreenshotsOnly}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 shadow-2xs transition-colors hover:bg-emerald-50 disabled:opacity-60 dark:border-emerald-500/30 dark:bg-slate-900 dark:text-emerald-300 dark:hover:bg-emerald-950/50"
              >
                {capturingShots ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Camera className="h-3.5 w-3.5" />
                )}
                {capturingShots
                  ? "Mengambil..."
                  : "Ambil Screenshot Desktop & HP"}
              </button>
            </div>

            {shotNote && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{shotNote}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Slot 1: Desktop Website */}
              <div className="space-y-2.5 rounded-xl border border-slate-200/90 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <Monitor className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    Versi Website (Desktop)
                  </span>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[10px] dark:border-slate-700 dark:bg-slate-950">
                    <button
                      type="button"
                      onClick={() => setThumbnailMode("upload")}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold ${
                        thumbnailMode === "upload"
                          ? "bg-emerald-600 text-white"
                          : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      <Upload className="h-2.5 w-2.5" />
                      Upload
                    </button>
                    <button
                      type="button"
                      onClick={() => setThumbnailMode("url")}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold ${
                        thumbnailMode === "url"
                          ? "bg-emerald-600 text-white"
                          : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      <Link2 className="h-2.5 w-2.5" />
                      URL
                    </button>
                  </div>
                </div>

                {thumbnailMode === "upload" ? (
                  <>
                    <input
                      ref={desktopFileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={(e) =>
                        handleFileUpload(e.target.files?.[0], "desktop")
                      }
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingDesktop}
                      onClick={() => desktopFileInputRef.current?.click()}
                      className="flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-3 py-3 text-center transition-colors hover:border-emerald-400 hover:bg-emerald-50/40 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950/60"
                    >
                      {uploadingDesktop ? (
                        <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                      ) : (
                        <ImagePlus className="mb-1 h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      )}
                      <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                        {uploadingDesktop
                          ? "Mengunggah..."
                          : "Upload Screenshot Desktop"}
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        Rasio 16:10 · maks. 5 MB
                      </span>
                    </button>
                  </>
                ) : (
                  <input
                    type="text"
                    value={thumbnailUrl}
                    onChange={(e) => setThumbnailUrl(e.target.value)}
                    placeholder="https://contoh.com/desktop.png"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 font-mono text-[11px] text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-900"
                  />
                )}

                {thumbnailUrl && (
                  <div className="flex items-center gap-2 rounded-lg border border-slate-200/80 bg-slate-50/80 p-1.5 dark:border-slate-800 dark:bg-slate-950/60">
                    <img
                      src={thumbnailUrl}
                      alt="Preview Desktop"
                      className="h-9 w-14 shrink-0 rounded-md bg-slate-900 object-cover object-top"
                    />
                    <p className="min-w-0 flex-1 truncate font-mono text-[10px] text-slate-500 dark:text-slate-400">
                      {thumbnailUrl}
                    </p>
                    <button
                      type="button"
                      onClick={() => setThumbnailUrl("")}
                      title="Hapus thumbnail desktop"
                      className="rounded-md p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Slot 2: Smartphone Mobile */}
              <div className="space-y-2.5 rounded-xl border border-slate-200/90 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <Smartphone className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                    Versi Smartphone (HP)
                  </span>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[10px] dark:border-slate-700 dark:bg-slate-950">
                    <button
                      type="button"
                      onClick={() => setMobileThumbnailMode("upload")}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold ${
                        mobileThumbnailMode === "upload"
                          ? "bg-emerald-600 text-white"
                          : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      <Upload className="h-2.5 w-2.5" />
                      Upload
                    </button>
                    <button
                      type="button"
                      onClick={() => setMobileThumbnailMode("url")}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold ${
                        mobileThumbnailMode === "url"
                          ? "bg-emerald-600 text-white"
                          : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      <Link2 className="h-2.5 w-2.5" />
                      URL
                    </button>
                  </div>
                </div>

                {mobileThumbnailMode === "upload" ? (
                  <>
                    <input
                      ref={mobileFileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={(e) =>
                        handleFileUpload(e.target.files?.[0], "mobile")
                      }
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingMobile}
                      onClick={() => mobileFileInputRef.current?.click()}
                      className="flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-3 py-3 text-center transition-colors hover:border-emerald-400 hover:bg-emerald-50/40 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950/60"
                    >
                      {uploadingMobile ? (
                        <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                      ) : (
                        <ImagePlus className="mb-1 h-4 w-4 text-teal-600 dark:text-teal-400" />
                      )}
                      <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                        {uploadingMobile
                          ? "Mengunggah..."
                          : "Upload Screenshot HP"}
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        Potret 9:18 (opsional)
                      </span>
                    </button>
                  </>
                ) : (
                  <input
                    type="text"
                    value={mobileThumbnailUrl}
                    onChange={(e) => setMobileThumbnailUrl(e.target.value)}
                    placeholder="https://contoh.com/mobile.png"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 font-mono text-[11px] text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-900"
                  />
                )}

                {mobileThumbnailUrl && (
                  <div className="flex items-center gap-2 rounded-lg border border-slate-200/80 bg-slate-50/80 p-1.5 dark:border-slate-800 dark:bg-slate-950/60">
                    <img
                      src={mobileThumbnailUrl}
                      alt="Preview Smartphone"
                      className="h-9 w-6 shrink-0 rounded-md bg-slate-900 object-cover object-top"
                    />
                    <p className="min-w-0 flex-1 truncate font-mono text-[10px] text-slate-500 dark:text-slate-400">
                      {mobileThumbnailUrl}
                    </p>
                    <button
                      type="button"
                      onClick={() => setMobileThumbnailUrl("")}
                      title="Hapus thumbnail smartphone"
                      className="rounded-md p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Live Card Mockup Preview */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                Pratinjau Tampilan Kartu Etalase (Website + Smartphone)
              </p>
              <div className="mx-auto aspect-[16/10] w-full max-w-[340px] overflow-hidden rounded-2xl border border-slate-200/90 shadow-md dark:border-slate-700">
                <DeviceShowcasePreview
                  desktopImage={thumbnailUrl}
                  mobileImage={mobileThumbnailUrl}
                  title={title || "Preview Website"}
                  url={url || "https://an.my.id"}
                  mode="combined"
                  variant="card"
                />
              </div>
            </div>
          </div>

          {/* Category, Status, Sort Order */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="pf-category"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Kategori
              </label>
              <input
                id="pf-category"
                type="text"
                list="category-suggestions"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Web App"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-900"
              />
              <datalist id="category-suggestions">
                {SUGGESTED_CATEGORIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="pf-status"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Status Website
              </label>
              <select
                id="pf-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-900"
              >
                <option value="live">Live (Aktif)</option>
                <option value="beta">Beta (Uji Coba)</option>
                <option value="maintenance">Maintenance</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="pf-order"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Urutan Tampil
              </label>
              <input
                id="pf-order"
                type="number"
                min={0}
                max={9999}
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-900"
              />
            </div>
          </div>

          {/* Tech Stack Tags */}
          <div>
            <label
              htmlFor="pf-tech"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Tech Stack / Label (tekan Enter untuk menambah)
            </label>
            <div className="flex gap-2">
              <input
                id="pf-tech"
                type="text"
                value={techInput}
                onChange={(e) => setTechInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === ",") {
                    e.preventDefault();
                    addTechTag(techInput);
                  }
                }}
                placeholder="Next.js, Tailwind, SQLite..."
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-900"
              />
              <button
                type="button"
                onClick={() => addTechTag(techInput)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah
              </button>
            </div>
            {techStack.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {techStack.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 font-mono text-xs font-medium text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => removeTechTag(tag)}
                      aria-label={`Hapus ${tag}`}
                      className="rounded-full p-0.5 hover:bg-emerald-200/70 dark:hover:bg-emerald-500/30"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Toggles */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/50">
              <div>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  Tampilkan di Etalase
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Publikasikan ke halaman utama
                </p>
              </div>
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-emerald-600"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/50">
              <div>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  Tandai Unggulan
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Pin di urutan atas etalase
                </p>
              </div>
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-emerald-600"
              />
            </label>
          </div>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50/90 px-6 py-4 dark:border-slate-800 dark:bg-slate-950/70">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            Batal
          </button>
          <button
            type="submit"
            form="project-crud-form"
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 transition-all hover:from-emerald-500 hover:to-teal-500 disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Menyimpan...
              </>
            ) : editingProject ? (
              "Simpan Perubahan"
            ) : (
              "Simpan Website"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
