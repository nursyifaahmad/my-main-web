import { randomBytes } from "node:crypto";
import dns from "node:dns/promises";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { getUploadsDir } from "./db";
import { validateImageMagicBytes } from "./validation";

const MAX_HTML_BYTES = 512 * 1024; // 512 KB
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_REDIRECTS = 5;

const BROWSER_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 NursyifaProjectBot/1.0";

export class SsrfBlockedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SsrfBlockedError";
  }
}

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split(".").map((n) => Number.parseInt(n, 10));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT / Tailscale)
  if (a === 127) return true; // 127.0.0.0/8 (loopback)
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local / cloud metadata)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 0 && parts[2] === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // benchmark
  if (a >= 224) return true; // multicast & reserved
  return false;
}

function isPrivateIp(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase();
  const family = net.isIP(ip);
  if (family === 4) {
    return isPrivateIpv4(ip);
  }
  if (family === 6) {
    if (ip === "::" || ip === "::1") return true;
    if (ip.startsWith("::ffff:")) {
      const mapped = ip.slice(7);
      if (net.isIP(mapped) === 4) return isPrivateIpv4(mapped);
    }
    if (ip.startsWith("fc") || ip.startsWith("fd")) return true; // ULA fc00::/7
    if (
      ip.startsWith("fe8") ||
      ip.startsWith("fe9") ||
      ip.startsWith("fea") ||
      ip.startsWith("feb")
    ) {
      return true; // link-local fe80::/10
    }
    if (ip.startsWith("ff")) return true; // multicast
    return false;
  }
  return true;
}

export async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new SsrfBlockedError("Format URL tidak valid.");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new SsrfBlockedError("Hanya protokol http:// dan https:// yang diizinkan.");
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    !host ||
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    throw new SsrfBlockedError(
      "URL mengarah ke alamat lokal/internal yang tidak diizinkan."
    );
  }

  if (net.isIP(host)) {
    if (isPrivateIp(host)) {
      throw new SsrfBlockedError(
        "URL mengarah ke alamat IP lokal/privat yang tidak diizinkan."
      );
    }
    return parsed;
  }

  try {
    const records = await dns.lookup(host, { all: true, verbatim: true });
    if (!records || records.length === 0) {
      throw new SsrfBlockedError(`Domain ${host} tidak dapat diresolusi.`);
    }
    for (const record of records) {
      if (isPrivateIp(record.address)) {
        throw new SsrfBlockedError(
          `Domain ${host} mengarah ke alamat IP internal yang tidak diizinkan.`
        );
      }
    }
  } catch (err) {
    if (err instanceof SsrfBlockedError) throw err;
    throw new SsrfBlockedError(
      `Domain ${host} tidak ditemukan atau gagal diakses.`
    );
  }

  return parsed;
}

async function safeFetch(
  initialUrl: string,
  options: { timeoutMs: number; accept?: string }
): Promise<{ response: Response; finalUrl: string }> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertSafePublicUrl(currentUrl);

    const response = await fetch(currentUrl, {
      method: "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(options.timeoutMs),
      headers: {
        "User-Agent": BROWSER_USER_AGENT,
        Accept:
          options.accept ||
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
      },
    });

    if (
      response.status >= 300 &&
      response.status < 400 &&
      response.headers.get("location")
    ) {
      const location = response.headers.get("location")!;
      // Pastikan body response sebelumnya dibuang agar socket tidak menggantung
      response.body?.cancel().catch(() => {});
      currentUrl = new URL(location, currentUrl).toString();
      continue;
    }

    return { response, finalUrl: currentUrl };
  }

  throw new Error("Terlalu banyak pengalihan (redirect) pada URL target.");
}

async function readResponseBufferWithLimit(
  response: Response,
  maxBytes: number
): Promise<Buffer> {
  if (!response.body) {
    const ab = await response.arrayBuffer();
    return Buffer.from(ab.slice(0, maxBytes));
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;

      if (total + value.byteLength > maxBytes) {
        const remaining = maxBytes - total;
        if (remaining > 0) {
          chunks.push(value.subarray(0, remaining));
          total += remaining;
        }
        await reader.cancel().catch(() => {});
        break;
      }

      chunks.push(value);
      total += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }

  return Buffer.concat(chunks, total);
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/\s+/g, " ")
    .trim();
}

function extractMetaMap(html: string): Record<string, string> {
  const map: Record<string, string> = {};
  const metaTagRegex = /<meta\b[^>]*>/gi;
  let match: RegExpExecArray | null;

  while ((match = metaTagRegex.exec(html)) !== null) {
    const tag = match[0];
    const nameMatch = tag.match(
      /\b(?:name|property)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i
    );
    const contentMatch = tag.match(
      /\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i
    );
    const key = (nameMatch?.[1] || nameMatch?.[2] || nameMatch?.[3] || "")
      .trim()
      .toLowerCase();
    const content = (
      contentMatch?.[1] ||
      contentMatch?.[2] ||
      contentMatch?.[3] ||
      ""
    ).trim();

    if (key && content && !map[key]) {
      map[key] = decodeHtmlEntities(content);
    }
  }
  return map;
}

function extractTitle(html: string): string {
  const m = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  return m ? decodeHtmlEntities(m[1]) : "";
}

function extractHeadings(html: string): string[] {
  const results: string[] = [];
  const seen = new Set<string>();
  const regex = /<h[1-3]\b[^>]*>([\s\S]*?)<\/h[1-3]>/gi;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(html)) !== null && results.length < 12) {
    const clean = decodeHtmlEntities(match[1].replace(/<[^>]+>/g, " "));
    if (clean.length >= 2 && clean.length <= 140 && !seen.has(clean.toLowerCase())) {
      seen.add(clean.toLowerCase());
      results.push(clean);
    }
  }
  return results;
}

function extractJsonLdSnippets(html: string): string[] {
  const snippets: string[] = [];
  const regex =
    /<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(html)) !== null && snippets.length < 3) {
    try {
      const parsed = JSON.parse(match[1].trim()) as Record<string, unknown>;
      const fields = [
        parsed["@type"],
        parsed.name,
        parsed.description,
        parsed.applicationCategory,
      ]
        .filter((v) => typeof v === "string" && v.trim().length > 0)
        .map((v) => String(v).trim());
      if (fields.length > 0) {
        snippets.push(fields.join(" — ").slice(0, 300));
      }
    } catch {
      // Abaikan JSON-LD tidak valid
    }
  }
  return snippets;
}

function extractVisibleText(html: string): string {
  const bodyMatch = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
  const source = bodyMatch ? bodyMatch[1] : html;
  const stripped = source
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|iframe|template)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ");
  return decodeHtmlEntities(stripped).slice(0, 3500);
}

function detectTechStack(
  html: string,
  headers: Headers,
  meta: Record<string, string>
): string[] {
  const found = new Set<string>();
  const lowerHtml = html.toLowerCase();
  const poweredBy = (headers.get("x-powered-by") || "").toLowerCase();
  const server = (headers.get("server") || "").toLowerCase();
  const generator = (meta.generator || "").toLowerCase();

  if (
    lowerHtml.includes("__next_data__") ||
    lowerHtml.includes("/_next/static") ||
    poweredBy.includes("next.js")
  ) {
    found.add("Next.js");
    found.add("React");
  }
  if (lowerHtml.includes("__nuxt") || lowerHtml.includes("/_nuxt/")) {
    found.add("Nuxt");
    found.add("Vue");
  }
  if (lowerHtml.includes("data-svelte") || lowerHtml.includes("__sveltekit")) {
    found.add("SvelteKit");
  }
  if (generator.includes("astro") || lowerHtml.includes("astro-island")) {
    found.add("Astro");
  }
  if (
    lowerHtml.includes("wp-content/") ||
    lowerHtml.includes("wp-includes/") ||
    generator.includes("wordpress")
  ) {
    found.add("WordPress");
  }
  if (
    lowerHtml.includes("laravel") ||
    (headers.get("set-cookie") || "").toLowerCase().includes("laravel_session")
  ) {
    found.add("Laravel");
  }
  if (poweredBy.includes("php")) {
    found.add("PHP");
  }
  if (poweredBy.includes("express")) {
    found.add("Express.js");
    found.add("Node.js");
  }
  if (
    lowerHtml.includes("tailwindcss") ||
    /class="[^"]*\b(?:bg-slate-|text-slate-|flex\s+items-center|rounded-2xl|grid-cols-)\b/.test(
      html
    )
  ) {
    found.add("Tailwind CSS");
  }
  if (
    lowerHtml.includes("bootstrap.min.css") ||
    lowerHtml.includes("bootstrap.bundle")
  ) {
    found.add("Bootstrap");
  }
  if (lowerHtml.includes("/@vite/client") || lowerHtml.includes("vite")) {
    found.add("Vite");
  }
  if (
    !found.has("React") &&
    (lowerHtml.includes("data-reactroot") || lowerHtml.includes("react-dom"))
  ) {
    found.add("React");
  }
  if (!found.has("Vue") && lowerHtml.includes("data-v-")) {
    found.add("Vue");
  }
  if (lowerHtml.includes("supabase")) {
    found.add("Supabase");
  }
  if (lowerHtml.includes("firebase")) {
    found.add("Firebase");
  }
  if (
    lowerHtml.includes('rel="manifest"') ||
    lowerHtml.includes("rel='manifest'")
  ) {
    found.add("PWA");
  }
  if (headers.get("cf-ray") || server.includes("cloudflare")) {
    found.add("Cloudflare");
  }

  return Array.from(found).slice(0, 8);
}

export interface WebsiteSnapshot {
  requestedUrl: string;
  finalUrl: string;
  hostname: string;
  httpStatus: number | null;
  fetchError: string | null;
  title: string;
  ogTitle: string;
  ogSiteName: string;
  metaDescription: string;
  ogDescription: string;
  ogImage: string;
  keywords: string;
  headings: string[];
  jsonLd: string[];
  visibleText: string;
  detectedTech: string[];
}

export async function fetchWebsiteSnapshot(
  rawUrl: string
): Promise<WebsiteSnapshot> {
  const initialParsed = await assertSafePublicUrl(rawUrl);

  const emptySnapshot: WebsiteSnapshot = {
    requestedUrl: rawUrl,
    finalUrl: initialParsed.toString(),
    hostname: initialParsed.hostname,
    httpStatus: null,
    fetchError: null,
    title: "",
    ogTitle: "",
    ogSiteName: "",
    metaDescription: "",
    ogDescription: "",
    ogImage: "",
    keywords: "",
    headings: [],
    jsonLd: [],
    visibleText: "",
    detectedTech: [],
  };

  try {
    const { response, finalUrl } = await safeFetch(rawUrl, { timeoutMs: 10000 });
    const finalParsed = new URL(finalUrl);
    const contentType = (response.headers.get("content-type") || "").toLowerCase();

    let html = "";
    if (
      contentType.includes("text/html") ||
      contentType.includes("application/xhtml") ||
      contentType === ""
    ) {
      const buf = await readResponseBufferWithLimit(response, MAX_HTML_BYTES);
      html = buf.toString("utf8");
    } else {
      response.body?.cancel().catch(() => {});
    }

    const meta = html ? extractMetaMap(html) : {};
    const rawOgImage =
      meta["og:image:secure_url"] ||
      meta["og:image"] ||
      meta["twitter:image"] ||
      meta["twitter:image:src"] ||
      "";

    let resolvedOgImage = "";
    if (rawOgImage) {
      try {
        resolvedOgImage = new URL(rawOgImage, finalUrl).toString();
      } catch {
        resolvedOgImage = "";
      }
    }

    return {
      requestedUrl: rawUrl,
      finalUrl,
      hostname: finalParsed.hostname,
      httpStatus: response.status,
      fetchError: null,
      title: html ? extractTitle(html) : "",
      ogTitle: meta["og:title"] || meta["twitter:title"] || "",
      ogSiteName: meta["og:site_name"] || meta["application-name"] || "",
      metaDescription: meta.description || "",
      ogDescription: meta["og:description"] || meta["twitter:description"] || "",
      ogImage: resolvedOgImage,
      keywords: meta.keywords || "",
      headings: html ? extractHeadings(html) : [],
      jsonLd: html ? extractJsonLdSnippets(html) : [],
      visibleText: html ? extractVisibleText(html) : "",
      detectedTech: html ? detectTechStack(html, response.headers, meta) : [],
    };
  } catch (err) {
    if (err instanceof SsrfBlockedError) {
      throw err;
    }
    return {
      ...emptySnapshot,
      fetchError:
        err instanceof Error
          ? err.message
          : "Website tidak merespons dalam batas waktu",
    };
  }
}

async function downloadImageAndSave(
  imageUrl: string,
  minBytes = 1024,
  prefix = "ai"
): Promise<string | null> {
  try {
    const { response } = await safeFetch(imageUrl, {
      timeoutMs: 12000,
      accept: "image/webp,image/png,image/jpeg,image/gif,*/*;q=0.8",
    });

    if (!response.ok) {
      response.body?.cancel().catch(() => {});
      return null;
    }

    const buffer = await readResponseBufferWithLimit(response, MAX_IMAGE_BYTES);
    if (buffer.length < minBytes) {
      return null;
    }

    const validated = validateImageMagicBytes(buffer);
    if (!validated) {
      return null;
    }

    const uploadsDir = getUploadsDir();
    fs.mkdirSync(uploadsDir, { recursive: true });

    const filename = `${prefix}-${Date.now()}-${randomBytes(4).toString("hex")}.${validated.ext}`;
    const targetPath = path.join(uploadsDir, filename);
    fs.writeFileSync(targetPath, buffer);

    return `/api/uploads/${filename}`;
  } catch {
    return null;
  }
}

type ScreenshotDevice = "desktop" | "mobile";

async function captureViaMicrolink(
  pageUrl: string,
  device: ScreenshotDevice
): Promise<string | null> {
  try {
    const isMobile = device === "mobile";
    const width = isMobile ? 390 : 1280;
    const height = isMobile ? 844 : 800;
    const endpoint = `https://api.microlink.io/?url=${encodeURIComponent(
      pageUrl
    )}&screenshot=true&meta=false&viewport.width=${width}&viewport.height=${height}&viewport.deviceScaleFactor=1&viewport.isMobile=${
      isMobile ? "true" : "false"
    }`;

    const res = await fetch(endpoint, {
      signal: AbortSignal.timeout(22000),
      headers: {
        "User-Agent": BROWSER_USER_AGENT,
        Accept: "application/json",
      },
    });
    if (!res.ok) return null;

    const json = (await res.json()) as {
      status?: string;
      data?: { screenshot?: { url?: string } };
    };
    const shotUrl = json?.data?.screenshot?.url;
    if (!shotUrl || !/^https?:\/\//i.test(shotUrl)) {
      return null;
    }

    return downloadImageAndSave(shotUrl, 4096, `ai-${device}`);
  } catch {
    return null;
  }
}

async function captureViaThumIo(
  pageUrl: string,
  device: ScreenshotDevice
): Promise<string | null> {
  try {
    const endpoint =
      device === "mobile"
        ? `https://image.thum.io/get/viewportWidth/390/width/390/crop/844/noanimate/${pageUrl}`
        : `https://image.thum.io/get/width/1280/crop/800/noanimate/${pageUrl}`;

    const res = await fetch(endpoint, {
      signal: AbortSignal.timeout(20000),
      headers: {
        "User-Agent": BROWSER_USER_AGENT,
        Accept: "image/png,image/jpeg,image/webp,*/*;q=0.8",
      },
    });
    if (!res.ok) return null;

    const buffer = await readResponseBufferWithLimit(res, MAX_IMAGE_BYTES);
    const validated = validateImageMagicBytes(buffer);
    if (!validated || validated.ext === "gif" || buffer.length < 6144) {
      return null;
    }

    const uploadsDir = getUploadsDir();
    fs.mkdirSync(uploadsDir, { recursive: true });
    const filename = `ai-${device}-${Date.now()}-${randomBytes(4).toString("hex")}.${validated.ext}`;
    fs.writeFileSync(path.join(uploadsDir, filename), buffer);
    return `/api/uploads/${filename}`;
  } catch {
    return null;
  }
}

async function captureViaMshots(pageUrl: string): Promise<string | null> {
  const endpoint = `https://s0.wp.com/mshots/v1/${encodeURIComponent(
    pageUrl
  )}?w=1280&h=800`;

  // mShots kadang mengembalikan GIF placeholder kecil (<15KB) pada request pertama sambil merender
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(endpoint, {
        signal: AbortSignal.timeout(12000),
        headers: { "User-Agent": BROWSER_USER_AGENT },
      });
      if (!res.ok) return null;

      const buffer = await readResponseBufferWithLimit(res, MAX_IMAGE_BYTES);
      const validated = validateImageMagicBytes(buffer);

      // Placeholder "Generating Preview" mShots berupa GIF berukuran kecil
      if (validated && validated.ext !== "gif" && buffer.length >= 12000) {
        const uploadsDir = getUploadsDir();
        fs.mkdirSync(uploadsDir, { recursive: true });
        const filename = `ai-desktop-${Date.now()}-${randomBytes(4).toString("hex")}.${validated.ext}`;
        fs.writeFileSync(path.join(uploadsDir, filename), buffer);
        return `/api/uploads/${filename}`;
      }

      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 2500));
      }
    } catch {
      return null;
    }
  }
  return null;
}

async function captureDesktopThumbnail(
  pageUrl: string,
  ogImageUrl: string,
  allowScreenshot: boolean
): Promise<{ url: string; source: "screenshot" | "og_image" | "none" }> {
  // Prioritaskan screenshot asli versi website Desktop (1280x800) agar tampil autentik di frame browser
  if (allowScreenshot) {
    const fromMicrolink = await captureViaMicrolink(pageUrl, "desktop");
    if (fromMicrolink) return { url: fromMicrolink, source: "screenshot" };

    const fromThumIo = await captureViaThumIo(pageUrl, "desktop");
    if (fromThumIo) return { url: fromThumIo, source: "screenshot" };

    const fromMshots = await captureViaMshots(pageUrl);
    if (fromMshots) return { url: fromMshots, source: "screenshot" };
  }

  // Fallback ke og:image jika screenshot tidak tersedia atau dimatikan
  if (ogImageUrl) {
    const savedOg = await downloadImageAndSave(ogImageUrl, 1024, "ai-desktop");
    if (savedOg) return { url: savedOg, source: "og_image" };
  }

  return { url: "", source: "none" };
}

async function captureMobileThumbnail(
  pageUrl: string,
  allowScreenshot: boolean
): Promise<{ url: string; source: "screenshot" | "none" }> {
  if (!allowScreenshot) {
    return { url: "", source: "none" };
  }

  const fromMicrolink = await captureViaMicrolink(pageUrl, "mobile");
  if (fromMicrolink) return { url: fromMicrolink, source: "screenshot" };

  const fromThumIo = await captureViaThumIo(pageUrl, "mobile");
  if (fromThumIo) return { url: fromThumIo, source: "screenshot" };

  return { url: "", source: "none" };
}

export async function captureDualThumbnailsLocally(
  pageUrl: string,
  ogImageUrl: string,
  allowScreenshot: boolean
): Promise<{
  thumbnail_url: string;
  thumbnail_source: "og_image" | "screenshot" | "none";
  mobile_thumbnail_url: string;
  mobile_thumbnail_source: "screenshot" | "none";
}> {
  const [desktop, mobile] = await Promise.all([
    captureDesktopThumbnail(pageUrl, ogImageUrl, allowScreenshot),
    captureMobileThumbnail(pageUrl, allowScreenshot),
  ]);

  return {
    thumbnail_url: desktop.url,
    thumbnail_source: desktop.source,
    mobile_thumbnail_url: mobile.url,
    mobile_thumbnail_source: mobile.source,
  };
}
