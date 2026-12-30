import { AI_PROVIDER_PRESETS } from "./ai-presets";
import type { ResolvedAiConfig } from "./ai-settings";
import type { WebsiteSnapshot } from "./site-analyzer";
import type { ProjectStatus } from "./types";
import { aiAnalysisOutputSchema } from "./validation";

const DEFAULT_CATEGORIES = [
  "Web App",
  "Sistem Informasi",
  "E-Commerce",
  "Company Profile",
  "Edukasi",
  "Tools",
  "Portofolio",
];

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function extractProviderErrorDetail(rawDetail: string): string {
  const trimmed = rawDetail.trim();
  if (!trimmed) return "";
  try {
    const parsed = JSON.parse(trimmed) as {
      error?: { message?: string } | string;
      message?: string;
    };
    if (typeof parsed.error === "string") return parsed.error.slice(0, 180);
    if (parsed.error && typeof parsed.error.message === "string") {
      return parsed.error.message.slice(0, 180);
    }
    if (typeof parsed.message === "string") return parsed.message.slice(0, 180);
  } catch {
    // bukan JSON
  }
  return trimmed.slice(0, 180);
}

function mapProviderHttpError(
  status: number,
  providerLabel: string,
  detail: string
): string {
  const shortDetail = extractProviderErrorDetail(detail);
  if (status === 401 || status === 403) {
    return `API Key ${providerLabel} tidak valid atau ditolak (${status})${shortDetail ? `: ${shortDetail}` : "."}`;
  }
  if (status === 404) {
    return `Model AI tidak ditemukan pada ${providerLabel}${shortDetail ? ` (${shortDetail})` : ""}. Klik "Muat Model Aktif" untuk melihat daftar model yang tersedia.`;
  }
  if (status === 429) {
    return `Batas kuota / rate limit ${providerLabel} tercapai (429). Coba lagi sebentar atau ganti model.`;
  }
  return `Permintaan ke ${providerLabel} gagal (${status})${shortDetail ? `: ${shortDetail}` : "."}`;
}

async function callGeminiJson(
  config: ResolvedAiConfig,
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const baseUrl = (
    config.baseUrl || AI_PROVIDER_PRESETS.gemini.defaultBaseUrl
  ).replace(/\/+$/, "");
  const cleanModel = config.model.trim().replace(/^models\//i, "");
  const endpoint = `${baseUrl}/models/${encodeURIComponent(
    cleanModel
  )}:generateContent`;

  const response = await fetch(endpoint, {
    method: "POST",
    signal: AbortSignal.timeout(25000),
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": config.apiKey,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemPrompt }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: userPrompt }],
        },
      ],
      generationConfig: {
        temperature: 0.25,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(
      mapProviderHttpError(
        response.status,
        AI_PROVIDER_PRESETS.gemini.label,
        errText
      )
    );
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
  if (!text) {
    throw new Error("Respons kosong dari Google Gemini.");
  }
  return text;
}

async function callOpenAiCompatibleJson(
  config: ResolvedAiConfig,
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const preset = AI_PROVIDER_PRESETS[config.provider];
  const baseUrl = (config.baseUrl || preset.defaultBaseUrl).replace(/\/+$/, "");
  const endpoint = `${baseUrl}/chat/completions`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${config.apiKey}`,
  };

  if (config.provider === "openrouter") {
    headers["HTTP-Referer"] =
      process.env.NEXT_PUBLIC_SITE_URL || "https://an.my.id";
    headers["X-Title"] = "Nursyifa Project";
  }

  const makeBody = (withJsonFormat: boolean) =>
    JSON.stringify({
      model: config.model,
      temperature: 0.25,
      ...(withJsonFormat ? { response_format: { type: "json_object" } } : {}),
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    });

  let response = await fetch(endpoint, {
    method: "POST",
    signal: AbortSignal.timeout(25000),
    headers,
    body: makeBody(true),
  });

  // Beberapa model gratis di OpenRouter tidak mendukung parameter response_format
  if (!response.ok && response.status === 400 && config.provider === "openrouter") {
    response = await fetch(endpoint, {
      method: "POST",
      signal: AbortSignal.timeout(25000),
      headers,
      body: makeBody(false),
    });
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(
      mapProviderHttpError(response.status, preset.label, errText)
    );
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content || "";
  if (!text) {
    throw new Error(`Respons kosong dari ${preset.label}.`);
  }
  return text;
}

export async function callAiProviderJson(
  config: ResolvedAiConfig,
  systemPrompt: string,
  userPrompt: string
): Promise<Record<string, unknown>> {
  const rawText =
    config.provider === "gemini"
      ? await callGeminiJson(config, systemPrompt, userPrompt)
      : await callOpenAiCompatibleJson(config, systemPrompt, userPrompt);

  const jsonText = extractJsonText(rawText);
  const parsed = JSON.parse(jsonText) as unknown;
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Format respons AI bukan objek JSON yang valid.");
  }
  return parsed as Record<string, unknown>;
}

export async function testAiConnection(
  config: ResolvedAiConfig
): Promise<{
  ok: boolean;
  latencyMs: number;
  providerLabel: string;
  model: string;
}> {
  if (!config.apiKey) {
    throw new Error("API Key belum diisi.");
  }

  const start = Date.now();
  await callAiProviderJson(
    config,
    'Balas hanya dengan objek JSON valid: {"status":"ok"}',
    "Tes koneksi singkat."
  );

  return {
    ok: true,
    latencyMs: Date.now() - start,
    providerLabel: AI_PROVIDER_PRESETS[config.provider].label,
    model: config.model.trim().replace(/^models\//i, ""),
  };
}

export interface AvailableAiModel {
  id: string;
  label: string;
}

export async function listAvailableModels(
  config: ResolvedAiConfig
): Promise<{ providerLabel: string; models: AvailableAiModel[] }> {
  if (!config.apiKey) {
    throw new Error("API Key belum diisi. Masukkan API Key terlebih dahulu.");
  }

  const preset = AI_PROVIDER_PRESETS[config.provider];
  const baseUrl = (config.baseUrl || preset.defaultBaseUrl).replace(/\/+$/, "");

  if (config.provider === "gemini") {
    const response = await fetch(`${baseUrl}/models?pageSize=100`, {
      method: "GET",
      signal: AbortSignal.timeout(15000),
      headers: {
        "x-goog-api-key": config.apiKey,
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      throw new Error(
        mapProviderHttpError(response.status, preset.label, errText)
      );
    }

    const data = (await response.json()) as {
      models?: Array<{
        name?: string;
        displayName?: string;
        supportedGenerationMethods?: string[];
      }>;
    };

    const excluded = /(embedding|imagen|veo|aqa|tts|audio|robotics|computer-use)/i;
    const rawModels = (data.models || [])
      .filter((m) => {
        const methods = m.supportedGenerationMethods || [];
        const id = (m.name || "").replace(/^models\//i, "");
        return (
          id.length > 0 &&
          methods.includes("generateContent") &&
          !excluded.test(id)
        );
      })
      .map((m) => {
        const id = (m.name || "").replace(/^models\//i, "");
        return {
          id,
          label: m.displayName?.trim() || id,
        };
      });

    // Prioritaskan model Flash / Helium / Gemini terbaru di urutan atas
    rawModels.sort((a, b) => {
      const score = (id: string) => {
        let s = 0;
        if (/flash/i.test(id)) s += 40;
        if (/helium/i.test(id)) s += 35;
        if (/pro/i.test(id)) s += 20;
        if (/lite/i.test(id)) s += 5;
        if (/exp|preview/i.test(id)) s -= 5;
        return s;
      };
      const diff = score(b.id) - score(a.id);
      return diff !== 0 ? diff : b.id.localeCompare(a.id);
    });

    return {
      providerLabel: preset.label,
      models: rawModels.slice(0, 40),
    };
  }

  // OpenAI / Groq / OpenRouter (/models)
  const headers: Record<string, string> = {
    Authorization: `Bearer ${config.apiKey}`,
    Accept: "application/json",
  };
  if (config.provider === "openrouter") {
    headers["HTTP-Referer"] =
      process.env.NEXT_PUBLIC_SITE_URL || "https://an.my.id";
    headers["X-Title"] = "Nursyifa Project";
  }

  const response = await fetch(`${baseUrl}/models`, {
    method: "GET",
    signal: AbortSignal.timeout(15000),
    headers,
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(
      mapProviderHttpError(response.status, preset.label, errText)
    );
  }

  const data = (await response.json()) as {
    data?: Array<{ id?: string; name?: string }>;
  };

  const nonChat =
    /(whisper|tts|dall-e|embedding|moderation|babbage|davinci|realtime|audio|transcribe|guard|rerank)/i;

  const filtered = (data.data || [])
    .filter((m) => Boolean(m.id) && !nonChat.test(String(m.id)))
    .map((m) => ({
      id: String(m.id),
      label: m.name?.trim() || String(m.id),
    }));

  filtered.sort((a, b) => {
    const score = (id: string) => {
      let s = 0;
      if (/:free$/i.test(id)) s += 50;
      if (/flash|mini|70b|instant/i.test(id)) s += 25;
      if (/gpt-4|gemini|llama-3/i.test(id)) s += 15;
      return s;
    };
    const diff = score(b.id) - score(a.id);
    return diff !== 0 ? diff : a.id.localeCompare(b.id);
  });

  return {
    providerLabel: preset.label,
    models: filtered.slice(0, 50),
  };
}

function inferStatusFromSnapshot(snapshot: WebsiteSnapshot): ProjectStatus {
  if (snapshot.httpStatus === 503 || snapshot.httpStatus === 502) {
    return "maintenance";
  }
  const combined =
    `${snapshot.title} ${snapshot.metaDescription} ${snapshot.headings.join(" ")}`.toLowerCase();
  if (
    combined.includes("under maintenance") ||
    combined.includes("sedang perbaikan") ||
    combined.includes("maintenance mode")
  ) {
    return "maintenance";
  }
  if (
    combined.includes("beta") ||
    combined.includes("coming soon") ||
    combined.includes("uji coba")
  ) {
    return "beta";
  }
  return "live";
}

function inferCategoryFromSnapshot(snapshot: WebsiteSnapshot): string {
  const text =
    `${snapshot.title} ${snapshot.metaDescription} ${snapshot.headings.join(" ")} ${snapshot.hostname}`.toLowerCase();

  if (
    text.includes("toko") ||
    text.includes("shop") ||
    text.includes("store") ||
    text.includes("produk") ||
    text.includes("keranjang") ||
    text.includes("katalog")
  ) {
    return "E-Commerce";
  }
  if (
    text.includes("belajar") ||
    text.includes("kursus") ||
    text.includes("lms") ||
    text.includes("sekolah") ||
    text.includes("akademik") ||
    text.includes("edukasi")
  ) {
    return "Edukasi";
  }
  if (
    text.includes("klinik") ||
    text.includes("sistem informasi") ||
    text.includes("simrs") ||
    text.includes("rekam medis") ||
    text.includes("manajemen") ||
    text.includes("administrasi")
  ) {
    return "Sistem Informasi";
  }
  if (
    text.includes("tool") ||
    text.includes("generator") ||
    text.includes("shortlink") ||
    text.includes("converter") ||
    text.includes("monitor")
  ) {
    return "Tools";
  }
  if (
    text.includes("profil") ||
    text.includes("company") ||
    text.includes("tentang kami") ||
    text.includes("jasa")
  ) {
    return "Company Profile";
  }
  return "Web App";
}

function cleanFallbackTitle(snapshot: WebsiteSnapshot): string {
  const raw = snapshot.ogSiteName || snapshot.ogTitle || snapshot.title;
  if (raw) {
    // Ambil bagian utama sebelum pemisah " | " atau " — " jika judul terlalu panjang
    const shortened = raw.split(/\s[|—–]\s/)[0]?.trim() || raw.trim();
    return shortened.slice(0, 120);
  }
  const label = snapshot.hostname.replace(/^www\./i, "").split(".")[0] || "Website";
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export interface AnalyzedProjectFields {
  title: string;
  tagline: string;
  summary: string;
  category: string;
  status: ProjectStatus;
  tech_stack: string[];
  featured: boolean;
  usedAi: boolean;
  providerLabel: string;
  model: string;
  warnings: string[];
}

function buildFallbackResult(
  snapshot: WebsiteSnapshot,
  warning: string
): AnalyzedProjectFields {
  const title = cleanFallbackTitle(snapshot);
  const rawDesc = snapshot.ogDescription || snapshot.metaDescription || "";
  const tagline = rawDesc
    ? rawDesc.slice(0, 180)
    : `Aplikasi dan layanan web ${title} yang dapat diakses melalui ${snapshot.hostname}.`;

  const headingSummary =
    snapshot.headings.length > 0
      ? `Bagian utama pada website ini mencakup: ${snapshot.headings
          .slice(0, 4)
          .join(", ")}.`
      : "";

  const summary = [
    rawDesc ||
      `${title} adalah website berbasis web yang diakses melalui ${snapshot.finalUrl}.`,
    headingSummary ||
      "Silakan tinjau dan lengkapi ringkasan fitur unggulan website ini sebelum menyimpan ke etalase Nursyifa Project.",
  ]
    .filter(Boolean)
    .join("\n\n")
    .slice(0, 2500);

  return {
    title,
    tagline,
    summary,
    category: inferCategoryFromSnapshot(snapshot),
    status: inferStatusFromSnapshot(snapshot),
    tech_stack: snapshot.detectedTech.slice(0, 6),
    featured: false,
    usedAi: false,
    providerLabel: "Metadata Fallback",
    model: "-",
    warnings: [warning],
  };
}

export async function analyzeWebsiteWithAi(
  snapshot: WebsiteSnapshot,
  config: ResolvedAiConfig,
  existingCategories: string[]
): Promise<AnalyzedProjectFields> {
  if (!config.apiKey) {
    return buildFallbackResult(
      snapshot,
      "API Key AI belum diatur. Form diisi dari metadata dasar website — atur API Key di menu Pengaturan untuk hasil analisis AI penuh."
    );
  }

  const allCategories = Array.from(
    new Set([...DEFAULT_CATEGORIES, ...existingCategories])
  );

  const systemPrompt = `Kamu adalah asisten editor etalase portofolio web untuk "Nursyifa Project".
Tugasmu menganalisis informasi sebuah website dan mengisi form katalog website secara akurat, rapi, dan profesional dalam BAHASA INDONESIA.

Aturan wajib:
1. Jawab HANYA berupa objek JSON valid tanpa teks tambahan atau markdown.
2. Semua teks ("tagline" dan "summary") WAJIB ditulis dalam Bahasa Indonesia yang natural, informatif, dan profesional (meskipun website aslinya berbahasa Inggris).
3. Struktur JSON yang wajib dikembalikan:
{
  "title": "Nama website/aplikasi yang bersih dan ringkas (maks 80 karakter, tanpa embel-embel seperti '| Home')",
  "tagline": "1 kalimat ringkas dan menarik untuk kartu etalase (maks 160 karakter)",
  "summary": "2 paragraf ringkasan lengkap yang menjelaskan kegunaan, target pengguna, dan fitur utama website (pisahkan paragraf dengan \\n\\n, sekitar 60-140 kata)",
  "category": "Pilih salah satu yang paling cocok dari: ${allCategories.join(", ")} (atau kategori singkat baru jika benar-benar berbeda)",
  "status": "live | beta | maintenance",
  "tech_stack": ["maksimal 6 nama teknologi/platform singkat yang relevan berdasarkan sinyal deteksi dan konteks website"],
  "featured": false
}
4. Jangan mengarang fitur yang tidak berdasar; jika konten website minim (misal halaman login/SPA), jelaskan secara jujur dan profesional berdasarkan judul, domain, dan metadata yang tersedia.
5. Gunakan "status": "maintenance" hanya jika HTTP 502/503 atau ada pesan perbaikan eksplisit; "beta" jika ada label beta/uji coba/coming soon; selain itu "live".`;

  const userPayload = {
    url: snapshot.finalUrl,
    hostname: snapshot.hostname,
    http_status: snapshot.httpStatus,
    fetch_error: snapshot.fetchError,
    html_title: snapshot.title,
    og_title: snapshot.ogTitle,
    og_site_name: snapshot.ogSiteName,
    meta_description: snapshot.metaDescription,
    og_description: snapshot.ogDescription,
    keywords: snapshot.keywords,
    headings: snapshot.headings,
    json_ld: snapshot.jsonLd,
    detected_tech_signals: snapshot.detectedTech,
    visible_text_excerpt: snapshot.visibleText,
  };

  try {
    const rawJson = await callAiProviderJson(
      config,
      systemPrompt,
      `Analisis data website berikut dan hasilkan JSON isian form:\n${JSON.stringify(
        userPayload,
        null,
        2
      )}`
    );

    // Normalisasi ringan sebelum validasi Zod agar toleran pada variasi minor LLM
    const techArray = Array.isArray(rawJson.tech_stack)
      ? rawJson.tech_stack
          .map((t) => String(t).trim())
          .filter((t) => t.length > 0 && t.length <= 32)
          .slice(0, 6)
      : snapshot.detectedTech.slice(0, 6);

    const normalizedCandidate = {
      title: String(rawJson.title || cleanFallbackTitle(snapshot))
        .trim()
        .slice(0, 120),
      tagline: String(rawJson.tagline || "")
        .trim()
        .slice(0, 200),
      summary: String(rawJson.summary || "")
        .trim()
        .slice(0, 3000),
      category: String(rawJson.category || inferCategoryFromSnapshot(snapshot))
        .trim()
        .slice(0, 50),
      status:
        rawJson.status === "beta" || rawJson.status === "maintenance"
          ? rawJson.status
          : "live",
      tech_stack:
        techArray.length > 0 ? techArray : snapshot.detectedTech.slice(0, 6),
      featured: Boolean(rawJson.featured),
    };

    const parsed = aiAnalysisOutputSchema.safeParse(normalizedCandidate);
    if (!parsed.success) {
      throw new Error(
        parsed.error.issues[0]?.message || "Output AI tidak sesuai skema form"
      );
    }

    const warnings: string[] = [];
    if (snapshot.fetchError) {
      warnings.push(
        `Halaman target sulit diakses langsung (${snapshot.fetchError}); analisis dilakukan berdasarkan informasi yang tersedia.`
      );
    }

    return {
      ...parsed.data,
      usedAi: true,
      providerLabel: AI_PROVIDER_PRESETS[config.provider].label,
      model: config.model,
      warnings,
    };
  } catch (err) {
    const reason =
      err instanceof Error ? err.message : "Gagal menghubungi layanan AI";
    return buildFallbackResult(
      snapshot,
      `${reason} — Form diisi sementara dari metadata dasar website.`
    );
  }
}
