"use client";

import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  PlugZap,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  UserCog,
} from "lucide-react";
import { useState } from "react";
import { AI_PROVIDER_LIST, AI_PROVIDER_PRESETS } from "@/lib/ai-presets";
import type { AiProvider, AiSettingsPublic, SiteSettings } from "@/lib/types";

interface SettingsFormProps {
  initialSettings: SiteSettings;
  initialAiSettings: AiSettingsPublic;
}

export function SettingsForm({
  initialSettings,
  initialAiSettings,
}: SettingsFormProps) {
  const [settings, setSettings] = useState<SiteSettings>(initialSettings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Konfigurasi AI Auto-Fill
  const [aiSettings, setAiSettings] =
    useState<AiSettingsPublic>(initialAiSettings);
  const [aiApiKeyInput, setAiApiKeyInput] = useState("");
  const [showAiKey, setShowAiKey] = useState(false);
  const [savingAi, setSavingAi] = useState(false);
  const [testingAi, setTestingAi] = useState(false);
  const [loadingModels, setLoadingModels] = useState(false);
  const [fetchedModels, setFetchedModels] = useState<
    Array<{ id: string; label: string }>
  >([]);
  const [aiMessage, setAiMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Ganti password admin
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const activePreset = AI_PROVIDER_PRESETS[aiSettings.provider];

  const handleFieldChange = (field: keyof SiteSettings, value: string) => {
    setSettings((prev) => ({ ...prev, [field]: value }));
  };

  const handleProviderChange = (nextProvider: AiProvider) => {
    const preset = AI_PROVIDER_PRESETS[nextProvider];
    setFetchedModels([]);
    setAiSettings((prev) => ({
      ...prev,
      provider: nextProvider,
      model: preset.defaultModel,
      base_url: "",
    }));
  };

  const handleLoadAvailableModels = async () => {
    setAiMessage(null);
    setLoadingModels(true);

    try {
      const res = await fetch("/api/admin/ai-settings/models", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: aiSettings.provider,
          model: aiSettings.model.trim() || activePreset.defaultModel,
          api_key: aiApiKeyInput.trim(),
          clear_api_key: false,
          base_url: aiSettings.base_url.trim(),
          auto_screenshot: aiSettings.auto_screenshot,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        providerLabel?: string;
        models?: Array<{ id: string; label: string }>;
        error?: string;
      };

      if (!res.ok || !data.ok || !data.models) {
        setAiMessage({
          type: "error",
          text: data.error || "Gagal memuat daftar model aktif.",
        });
        return;
      }

      setFetchedModels(data.models);
      if (data.models.length === 0) {
        setAiMessage({
          type: "error",
          text: `Tidak ada model teks aktif yang dikembalikan oleh ${data.providerLabel}.`,
        });
        return;
      }

      // Jika model saat ini tidak ada dalam daftar aktif, otomatis pilih model rekomendasi teratas
      const currentExists = data.models.some((m) => m.id === aiSettings.model);
      if (!currentExists) {
        setAiSettings((prev) => ({ ...prev, model: data.models![0].id }));
      }

      setAiMessage({
        type: "success",
        text: `Berhasil memuat ${data.models.length} model aktif dari ${data.providerLabel}. Klik salah satu model di bawah untuk memilih.`,
      });
    } catch {
      setAiMessage({
        type: "error",
        text: "Gagal terhubung ke server saat memuat daftar model.",
      });
    } finally {
      setLoadingModels(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsMessage(null);
    setSavingSettings(true);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = (await res.json()) as {
        settings?: SiteSettings;
        error?: string;
      };

      if (!res.ok || !data.settings) {
        setSettingsMessage({
          type: "error",
          text: data.error || "Gagal menyimpan pengaturan situs",
        });
        return;
      }

      setSettings(data.settings);
      setSettingsMessage({
        type: "success",
        text: "Pengaturan profil & halaman utama berhasil disimpan.",
      });
    } catch {
      setSettingsMessage({
        type: "error",
        text: "Gagal terhubung ke server.",
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveAiSettings = async (
    e: React.FormEvent,
    clearKey = false
  ) => {
    e.preventDefault();
    setAiMessage(null);
    setSavingAi(true);

    try {
      const res = await fetch("/api/admin/ai-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: aiSettings.provider,
          model: aiSettings.model.trim() || activePreset.defaultModel,
          api_key: clearKey ? "" : aiApiKeyInput.trim(),
          clear_api_key: clearKey,
          base_url: aiSettings.base_url.trim(),
          auto_screenshot: aiSettings.auto_screenshot,
        }),
      });

      const data = (await res.json()) as {
        settings?: AiSettingsPublic;
        error?: string;
      };

      if (!res.ok || !data.settings) {
        setAiMessage({
          type: "error",
          text: data.error || "Gagal menyimpan konfigurasi AI.",
        });
        return;
      }

      setAiSettings(data.settings);
      setAiApiKeyInput("");
      setAiMessage({
        type: "success",
        text: clearKey
          ? "API Key tersimpan di database berhasil dihapus."
          : "Konfigurasi AI Auto-Fill berhasil disimpan dengan aman.",
      });
    } catch {
      setAiMessage({
        type: "error",
        text: "Gagal terhubung ke server.",
      });
    } finally {
      setSavingAi(false);
    }
  };

  const handleTestAiConnection = async () => {
    setAiMessage(null);
    setTestingAi(true);

    try {
      const res = await fetch("/api/admin/ai-settings/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: aiSettings.provider,
          model: aiSettings.model.trim() || activePreset.defaultModel,
          api_key: aiApiKeyInput.trim(),
          clear_api_key: false,
          base_url: aiSettings.base_url.trim(),
          auto_screenshot: aiSettings.auto_screenshot,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        latencyMs?: number;
        providerLabel?: string;
        model?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setAiMessage({
          type: "error",
          text: data.error || "Pengujian koneksi AI gagal.",
        });
        return;
      }

      setAiMessage({
        type: "success",
        text: `Koneksi berhasil ke ${data.providerLabel} (${data.model}) dalam ${data.latencyMs} ms!`,
      });
    } catch {
      setAiMessage({
        type: "error",
        text: "Gagal terhubung ke server saat menguji AI.",
      });
    } finally {
      setTestingAi(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMessage(null);
    setSavingPassword(true);

    try {
      const res = await fetch("/api/auth/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };

      if (!res.ok) {
        setPasswordMessage({
          type: "error",
          text: data.error || "Gagal memperbarui password",
        });
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMessage({
        type: "success",
        text: data.message || "Password admin berhasil diperbarui.",
      });
    } catch {
      setPasswordMessage({
        type: "error",
        text: "Gagal terhubung ke server.",
      });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Pengaturan Profil, AI & Keamanan
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Ubah identitas Nursyifa Project, atur provider AI Auto-Fill, dan kelola password akun admin.
        </p>
      </div>

      {/* Site Profile Form */}
      <form
        onSubmit={handleSaveSettings}
        className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900/90"
      >
        <div className="mb-5 flex items-center gap-2 border-b border-slate-200/80 pb-4 dark:border-slate-800">
          <UserCog className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Profil & Tampilan Halaman Utama
          </h2>
        </div>

        {settingsMessage && (
          <div
            className={`mb-5 flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium ${
              settingsMessage.type === "success"
                ? "border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300"
                : "border border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300"
            }`}
          >
            {settingsMessage.type === "success" && (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{settingsMessage.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Nama Website / Brand
            </label>
            <input
              type="text"
              required
              value={settings.site_name}
              onChange={(e) => handleFieldChange("site_name", e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-900"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Tagline Singkat
            </label>
            <input
              type="text"
              value={settings.site_tagline}
              onChange={(e) => handleFieldChange("site_tagline", e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-900"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Judul Utama (Hero)
            </label>
            <input
              type="text"
              required
              value={settings.hero_title}
              onChange={(e) => handleFieldChange("hero_title", e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-900"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Deskripsi / Bio Singkat
            </label>
            <textarea
              rows={3}
              value={settings.hero_description}
              onChange={(e) =>
                handleFieldChange("hero_description", e.target.value)
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-900"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Email Kontak
            </label>
            <input
              type="email"
              value={settings.contact_email}
              onChange={(e) =>
                handleFieldChange("contact_email", e.target.value)
              }
              placeholder="nama@an.my.id"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-900"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Link WhatsApp
            </label>
            <input
              type="url"
              value={settings.whatsapp_url}
              onChange={(e) => handleFieldChange("whatsapp_url", e.target.value)}
              placeholder="https://wa.me/628xxxxxxxxxx"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 font-mono text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-900"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Link GitHub
            </label>
            <input
              type="url"
              value={settings.github_url}
              onChange={(e) => handleFieldChange("github_url", e.target.value)}
              placeholder="https://github.com/username"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 font-mono text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-900"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Link Instagram
            </label>
            <input
              type="url"
              value={settings.instagram_url}
              onChange={(e) =>
                handleFieldChange("instagram_url", e.target.value)
              }
              placeholder="https://instagram.com/username"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 font-mono text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-900"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Link LinkedIn
            </label>
            <input
              type="url"
              value={settings.linkedin_url}
              onChange={(e) => handleFieldChange("linkedin_url", e.target.value)}
              placeholder="https://linkedin.com/in/username"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 font-mono text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-900"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Teks Footer
            </label>
            <input
              type="text"
              value={settings.footer_text}
              onChange={(e) => handleFieldChange("footer_text", e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-900"
            />
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 transition-all hover:from-emerald-500 hover:to-teal-500 disabled:opacity-60"
          >
            {savingSettings ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Simpan Pengaturan
          </button>
        </div>
      </form>

      {/* AI Auto-Fill Configuration Form */}
      <form
        id="konfigurasi-ai"
        onSubmit={(e) => handleSaveAiSettings(e, false)}
        className="scroll-mt-24 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900/90"
      >
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Konfigurasi AI Auto-Fill Website
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Digunakan oleh tombol &ldquo;Analisis dengan AI&rdquo; pada form Tambah/Edit Website. API Key dienkripsi AES-256-GCM.
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              aiSettings.has_api_key
                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300"
                : "bg-amber-50 text-amber-700 ring-1 ring-amber-500/25 dark:bg-amber-500/15 dark:text-amber-300"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                aiSettings.has_api_key ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
            {aiSettings.source === "database"
              ? `Aktif (${aiSettings.api_key_masked})`
              : aiSettings.source === "env"
                ? `Aktif dari .env (${aiSettings.api_key_masked})`
                : "API Key belum diatur"}
          </span>
        </div>

        {aiMessage && (
          <div
            className={`mb-5 flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium ${
              aiMessage.type === "success"
                ? "border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300"
                : "border border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300"
            }`}
          >
            {aiMessage.type === "success" && (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{aiMessage.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="ai-provider"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Provider AI
            </label>
            <select
              id="ai-provider"
              value={aiSettings.provider}
              onChange={(e) =>
                handleProviderChange(e.target.value as AiProvider)
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-900"
            >
              {AI_PROVIDER_LIST.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="ai-model"
                className="text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Model AI
              </label>
              <button
                type="button"
                disabled={loadingModels || savingAi || testingAi}
                onClick={handleLoadAvailableModels}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold text-emerald-600 transition-colors hover:bg-emerald-50 disabled:opacity-60 dark:text-emerald-400 dark:hover:bg-emerald-950/50"
              >
                <RefreshCw
                  className={`h-3 w-3 ${loadingModels ? "animate-spin" : ""}`}
                />
                {loadingModels ? "Memuat..." : "Muat Model Aktif"}
              </button>
            </div>
            <input
              id="ai-model"
              type="text"
              required
              value={aiSettings.model}
              onChange={(e) =>
                setAiSettings((prev) => ({ ...prev, model: e.target.value }))
              }
              placeholder={activePreset.defaultModel}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 font-mono text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-900"
            />
            {fetchedModels.length > 0 ? (
              <div className="mt-2 max-h-32 overflow-y-auto rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-2 dark:border-emerald-500/25 dark:bg-emerald-950/20">
                <p className="mb-1.5 text-[10px] font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-300">
                  Model Aktif Tersedia ({fetchedModels.length}):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {fetchedModels.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      title={m.label}
                      onClick={() =>
                        setAiSettings((prev) => ({ ...prev, model: m.id }))
                      }
                      className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-medium transition-colors ${
                        aiSettings.model === m.id
                          ? "bg-emerald-600 text-white"
                          : "bg-white text-slate-700 hover:bg-emerald-100 hover:text-emerald-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-emerald-500/20"
                      }`}
                    >
                      {m.id}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {activePreset.suggestedModels.map((modelName) => (
                  <button
                    key={modelName}
                    type="button"
                    onClick={() =>
                      setAiSettings((prev) => ({ ...prev, model: modelName }))
                    }
                    className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-medium transition-colors ${
                      aiSettings.model === modelName
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {modelName}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="sm:col-span-2">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="ai-api-key"
                className="text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                API Key {activePreset.label}
              </label>
              <a
                href={activePreset.keyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
              >
                Buat / ambil API Key
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  id="ai-api-key"
                  type={showAiKey ? "text" : "password"}
                  autoComplete="off"
                  value={aiApiKeyInput}
                  onChange={(e) => setAiApiKeyInput(e.target.value)}
                  placeholder={
                    aiSettings.has_api_key
                      ? `Tersimpan (${aiSettings.api_key_masked}) — kosongkan jika tidak ingin mengganti`
                      : `Tempel API Key (${activePreset.keyHint})`
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pr-10 pl-3.5 font-mono text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-900"
                />
                <button
                  type="button"
                  onClick={() => setShowAiKey((prev) => !prev)}
                  aria-label={showAiKey ? "Sembunyikan API Key" : "Tampilkan API Key"}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showAiKey ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {aiSettings.source === "database" && (
                <button
                  type="button"
                  disabled={savingAi}
                  onClick={(e) => handleSaveAiSettings(e, true)}
                  title="Hapus API Key dari database"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-3 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-60 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus Key
                </button>
              )}
            </div>
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="ai-base-url"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Custom Base URL (Opsional — kosongkan untuk endpoint standar)
            </label>
            <input
              id="ai-base-url"
              type="url"
              value={aiSettings.base_url}
              onChange={(e) =>
                setAiSettings((prev) => ({ ...prev, base_url: e.target.value }))
              }
              placeholder={activePreset.defaultBaseUrl}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 font-mono text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-900"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/50">
              <div>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  Ambil Screenshot Otomatis (Fallback Thumbnail)
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Jika website tidak memiliki og:image, ambil screenshot ringan dan simpan lokal di server Mini PC.
                </p>
              </div>
              <input
                type="checkbox"
                checked={aiSettings.auto_screenshot}
                onChange={(e) =>
                  setAiSettings((prev) => ({
                    ...prev,
                    auto_screenshot: e.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 accent-emerald-600"
              />
            </label>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={testingAi || savingAi}
            onClick={handleTestAiConnection}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-emerald-300 hover:text-emerald-700 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-emerald-500/50 dark:hover:text-emerald-300"
          >
            {testingAi ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <PlugZap className="h-4 w-4" />
            )}
            Uji Koneksi AI
          </button>

          <button
            type="submit"
            disabled={savingAi || testingAi}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 transition-all hover:from-emerald-500 hover:to-teal-500 disabled:opacity-60"
          >
            {savingAi ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Simpan Konfigurasi AI
          </button>
        </div>
      </form>

      {/* Change Password Form */}
      <form
        onSubmit={handleChangePassword}
        className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900/90"
      >
        <div className="mb-5 flex items-center gap-2 border-b border-slate-200/80 pb-4 dark:border-slate-800">
          <KeyRound className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Ganti Password Admin
          </h2>
        </div>

        {passwordMessage && (
          <div
            className={`mb-5 flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium ${
              passwordMessage.type === "success"
                ? "border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300"
                : "border border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300"
            }`}
          >
            {passwordMessage.type === "success" && (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{passwordMessage.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Password Saat Ini
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-900"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Password Baru (min. 8 karakter)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-900"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Konfirmasi Password Baru
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-900"
            />
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="submit"
            disabled={savingPassword}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60 dark:border-slate-700 dark:bg-emerald-600 dark:hover:bg-emerald-500"
          >
            {savingPassword ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <KeyRound className="h-4 w-4" />
            )}
            Perbarui Password
          </button>
        </div>
      </form>
    </div>
  );
}
