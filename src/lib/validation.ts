import { z } from "zod";

const HTTP_URL_REGEX = /^https?:\/\/.+/i;

const safeExternalUrl = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (!HTTP_URL_REGEX.test(val)) return false;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "URL harus valid dan diawali http:// atau https://" }
  );

const optionalSafeUrl = z
  .string()
  .trim()
  .optional()
  .default("")
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "URL harus diawali http:// atau https://" }
  );

const safeThumbnailUrl = z
  .string()
  .trim()
  .optional()
  .default("")
  .refine(
    (val) => {
      if (!val) return true;
      if (val.startsWith("/api/uploads/") || val.startsWith("/placeholders/")) {
        return !val.includes("..");
      }
      try {
        const parsed = new URL(val);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    {
      message:
        "URL gambar harus berupa file upload lokal atau URL http(s):// yang valid",
    }
  );

export const loginSchema = z.object({
  username: z.string().trim().min(1, "Username wajib diisi").max(64),
  password: z.string().min(1, "Password wajib diisi").max(128),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Password saat ini wajib diisi"),
    newPassword: z
      .string()
      .min(8, "Password baru minimal 8 karakter")
      .max(128, "Password baru terlalu panjang"),
    confirmPassword: z.string().min(1, "Konfirmasi password wajib diisi"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Konfirmasi password baru tidak cocok",
    path: ["confirmPassword"],
  });

export const projectInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Judul website minimal 2 karakter")
    .max(120, "Judul website maksimal 120 karakter"),
  tagline: z
    .string()
    .trim()
    .max(200, "Tagline maksimal 200 karakter")
    .optional()
    .default(""),
  summary: z
    .string()
    .trim()
    .min(10, "Ringkasan minimal 10 karakter")
    .max(3000, "Ringkasan maksimal 3000 karakter"),
  url: safeExternalUrl,
  thumbnail_url: safeThumbnailUrl,
  mobile_thumbnail_url: safeThumbnailUrl,
  category: z
    .string()
    .trim()
    .min(1, "Kategori wajib diisi")
    .max(50, "Kategori maksimal 50 karakter")
    .default("Web App"),
  status: z.enum(["live", "beta", "maintenance"]).default("live"),
  tech_stack: z
    .array(z.string().trim().min(1).max(32))
    .max(12, "Maksimal 12 teknologi")
    .optional()
    .default([]),
  featured: z.boolean().optional().default(false),
  is_published: z.boolean().optional().default(true),
  sort_order: z.coerce.number().int().min(0).max(9999).optional().default(0),
});

export const projectPatchSchema = projectInputSchema.partial();

export const siteSettingsSchema = z.object({
  site_name: z.string().trim().min(2, "Nama situs minimal 2 karakter").max(80),
  site_tagline: z.string().trim().max(160).optional().default(""),
  hero_title: z.string().trim().min(3, "Judul hero minimal 3 karakter").max(160),
  hero_description: z.string().trim().max(600).optional().default(""),
  owner_name: z.string().trim().max(80).optional().default("Nursyifa Project"),
  contact_email: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine(
      (val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      { message: "Format email tidak valid" }
    ),
  whatsapp_url: optionalSafeUrl,
  github_url: optionalSafeUrl,
  instagram_url: optionalSafeUrl,
  linkedin_url: optionalSafeUrl,
  footer_text: z.string().trim().max(160).optional().default(""),
});

export function slugify(text: string): string {
  const base = text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return base || "project";
}

export interface ValidatedImage {
  ext: "png" | "jpg" | "webp" | "gif";
  mime: string;
}

export function validateImageMagicBytes(buffer: Buffer): ValidatedImage | null {
  if (buffer.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: "png", mime: "image/png" };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }

  // GIF87a / GIF89a
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38 &&
    (buffer[4] === 0x37 || buffer[4] === 0x39) &&
    buffer[5] === 0x61
  ) {
    return { ext: "gif", mime: "image/gif" };
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { ext: "webp", mime: "image/webp" };
  }

  return null;
}

export function normalizeHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    if (!parsed.hostname || !parsed.hostname.includes(".")) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export const analyzeUrlSchema = z.object({
  url: z
    .string()
    .trim()
    .min(3, "Masukkan URL website terlebih dahulu")
    .max(2048, "URL terlalu panjang")
    .transform((val, ctx) => {
      const normalized = normalizeHttpUrl(val);
      if (!normalized) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Format URL website tidak valid (contoh: https://an.my.id)",
        });
        return z.NEVER;
      }
      return normalized;
    }),
});

export const aiSettingsInputSchema = z.object({
  provider: z.enum(["gemini", "openai", "groq", "openrouter"]),
  model: z.string().trim().min(1, "Nama model wajib diisi").max(120),
  api_key: z.string().trim().max(512).optional().default(""),
  clear_api_key: z.boolean().optional().default(false),
  base_url: optionalSafeUrl,
  auto_screenshot: z.boolean().optional().default(true),
});

export const aiAnalysisOutputSchema = z.object({
  title: z.string().trim().min(2).max(120),
  tagline: z.string().trim().max(200).optional().default(""),
  summary: z.string().trim().min(10).max(3000),
  category: z.string().trim().min(1).max(50).default("Web App"),
  status: z.enum(["live", "beta", "maintenance"]).default("live"),
  tech_stack: z
    .array(z.string().trim().min(1).max(32))
    .max(8)
    .optional()
    .default([]),
  featured: z.boolean().optional().default(false),
});
