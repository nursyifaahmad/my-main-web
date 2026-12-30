import fs from "node:fs";
import path from "node:path";
import { getDb, getUploadsDir } from "./db";
import { DEFAULT_SITE_SETTINGS } from "./seed";
import type {
  DailyClickPoint,
  DashboardStats,
  Project,
  ProjectStatus,
  SiteSettings,
} from "./types";
import { slugify } from "./validation";

interface RawProjectRow {
  id: number;
  slug: string;
  title: string;
  tagline: string;
  summary: string;
  url: string;
  thumbnail_url: string;
  mobile_thumbnail_url?: string;
  category: string;
  status: string;
  tech_stack: string;
  featured: number;
  is_published: number;
  sort_order: number;
  click_count: number;
  view_count: number;
  created_at: string;
  updated_at: string;
}

function normalizeStatus(status: string): ProjectStatus {
  if (status === "beta" || status === "maintenance") return status;
  return "live";
}

function parseTechStack(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed
        .map((item) => String(item).trim())
        .filter((item) => item.length > 0);
    }
    return [];
  } catch {
    return [];
  }
}

function toPlainProject(row: RawProjectRow): Project {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    title: String(row.title),
    tagline: String(row.tagline || ""),
    summary: String(row.summary),
    url: String(row.url),
    thumbnail_url: String(row.thumbnail_url || ""),
    mobile_thumbnail_url: String(row.mobile_thumbnail_url || ""),
    category: String(row.category || "Web App"),
    status: normalizeStatus(String(row.status)),
    tech_stack: parseTechStack(String(row.tech_stack || "[]")),
    featured: Boolean(row.featured),
    is_published: Boolean(row.is_published),
    sort_order: Number(row.sort_order || 0),
    click_count: Number(row.click_count || 0),
    view_count: Number(row.view_count || 0),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export function getPublishedProjects(): Project[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT * FROM projects
       WHERE is_published = 1
       ORDER BY featured DESC, sort_order ASC, id DESC`
    )
    .all() as unknown as RawProjectRow[];

  return rows.map(toPlainProject);
}

export function getAllProjects(): Project[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT * FROM projects
       ORDER BY sort_order ASC, featured DESC, id DESC`
    )
    .all() as unknown as RawProjectRow[];

  return rows.map(toPlainProject);
}

export function getProjectById(id: number): Project | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM projects WHERE id = ?")
    .get(id) as unknown as RawProjectRow | undefined;

  return row ? toPlainProject(row) : null;
}

function ensureUniqueSlug(baseSlug: string, excludeId?: number): string {
  const db = getDb();
  let candidate = baseSlug;
  let suffix = 2;

  while (true) {
    const existing = excludeId
      ? (db
          .prepare("SELECT id FROM projects WHERE slug = ? AND id != ?")
          .get(candidate, excludeId) as { id: number } | undefined)
      : (db
          .prepare("SELECT id FROM projects WHERE slug = ?")
          .get(candidate) as { id: number } | undefined);

    if (!existing) return candidate;
    candidate = `${baseSlug}-${suffix}`;
    suffix += 1;
  }
}

export interface CreateProjectInput {
  title: string;
  tagline: string;
  summary: string;
  url: string;
  thumbnail_url: string;
  mobile_thumbnail_url: string;
  category: string;
  status: ProjectStatus;
  tech_stack: string[];
  featured: boolean;
  is_published: boolean;
  sort_order: number;
}

export function createProject(input: CreateProjectInput): Project {
  const db = getDb();
  const slug = ensureUniqueSlug(slugify(input.title));

  const result = db
    .prepare(
      `INSERT INTO projects (
        slug, title, tagline, summary, url, thumbnail_url, mobile_thumbnail_url,
        category, status, tech_stack, featured, is_published, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      slug,
      input.title,
      input.tagline,
      input.summary,
      input.url,
      input.thumbnail_url,
      input.mobile_thumbnail_url,
      input.category,
      input.status,
      JSON.stringify(input.tech_stack),
      input.featured ? 1 : 0,
      input.is_published ? 1 : 0,
      input.sort_order
    );

  const created = getProjectById(Number(result.lastInsertRowid));
  if (!created) {
    throw new Error("Gagal membaca data website yang baru disimpan");
  }
  return created;
}

export function cleanupUnusedLocalUpload(
  thumbnailUrl: string,
  excludeProjectId?: number
): void {
  if (!thumbnailUrl.startsWith("/api/uploads/")) return;
  const filename = path.basename(thumbnailUrl);
  if (!/^[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp|gif)$/i.test(filename)) return;

  const db = getDb();
  const inUse = excludeProjectId
    ? (db
        .prepare(
          "SELECT COUNT(*) as count FROM projects WHERE (thumbnail_url = ? OR mobile_thumbnail_url = ?) AND id != ?"
        )
        .get(thumbnailUrl, thumbnailUrl, excludeProjectId) as { count: number })
    : (db
        .prepare(
          "SELECT COUNT(*) as count FROM projects WHERE thumbnail_url = ? OR mobile_thumbnail_url = ?"
        )
        .get(thumbnailUrl, thumbnailUrl) as { count: number });

  if (inUse.count === 0) {
    const filePath = path.join(getUploadsDir(), filename);
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch {
      // Abaikan jika file sudah tidak ada
    }
  }
}

export function updateProject(
  id: number,
  patch: Partial<CreateProjectInput>
): Project | null {
  const existing = getProjectById(id);
  if (!existing) return null;

  const db = getDb();
  const nextTitle = patch.title ?? existing.title;
  const nextSlug =
    patch.title && patch.title !== existing.title
      ? ensureUniqueSlug(slugify(nextTitle), id)
      : existing.slug;
  const nextThumbnail = patch.thumbnail_url ?? existing.thumbnail_url;
  const nextMobileThumbnail =
    patch.mobile_thumbnail_url ?? existing.mobile_thumbnail_url;

  db.prepare(
    `UPDATE projects SET
      slug = ?,
      title = ?,
      tagline = ?,
      summary = ?,
      url = ?,
      thumbnail_url = ?,
      mobile_thumbnail_url = ?,
      category = ?,
      status = ?,
      tech_stack = ?,
      featured = ?,
      is_published = ?,
      sort_order = ?,
      updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    nextSlug,
    nextTitle,
    patch.tagline ?? existing.tagline,
    patch.summary ?? existing.summary,
    patch.url ?? existing.url,
    nextThumbnail,
    nextMobileThumbnail,
    patch.category ?? existing.category,
    patch.status ?? existing.status,
    JSON.stringify(patch.tech_stack ?? existing.tech_stack),
    (patch.featured ?? existing.featured) ? 1 : 0,
    (patch.is_published ?? existing.is_published) ? 1 : 0,
    patch.sort_order ?? existing.sort_order,
    id
  );

  if (
    existing.thumbnail_url &&
    existing.thumbnail_url !== nextThumbnail &&
    existing.thumbnail_url !== nextMobileThumbnail &&
    existing.thumbnail_url.startsWith("/api/uploads/")
  ) {
    cleanupUnusedLocalUpload(existing.thumbnail_url, id);
  }

  if (
    existing.mobile_thumbnail_url &&
    existing.mobile_thumbnail_url !== nextMobileThumbnail &&
    existing.mobile_thumbnail_url !== nextThumbnail &&
    existing.mobile_thumbnail_url.startsWith("/api/uploads/")
  ) {
    cleanupUnusedLocalUpload(existing.mobile_thumbnail_url, id);
  }

  return getProjectById(id);
}

export function deleteProject(id: number): boolean {
  const existing = getProjectById(id);
  if (!existing) return false;

  const db = getDb();
  const res = db.prepare("DELETE FROM projects WHERE id = ?").run(id);
  if (Number(res.changes) > 0) {
    if (existing.thumbnail_url.startsWith("/api/uploads/")) {
      cleanupUnusedLocalUpload(existing.thumbnail_url);
    }
    if (existing.mobile_thumbnail_url.startsWith("/api/uploads/")) {
      cleanupUnusedLocalUpload(existing.mobile_thumbnail_url);
    }
    return true;
  }
  return false;
}

export function recordProjectEvent(
  projectId: number,
  eventType: "visit" | "modal_open"
): { click_count: number; view_count: number } | null {
  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM projects WHERE id = ? AND is_published = 1")
    .get(projectId) as { id: number } | undefined;

  if (!existing) return null;

  if (eventType === "visit") {
    db.prepare(
      "UPDATE projects SET click_count = click_count + 1 WHERE id = ?"
    ).run(projectId);
  } else {
    db.prepare(
      "UPDATE projects SET view_count = view_count + 1 WHERE id = ?"
    ).run(projectId);
  }

  db.prepare(
    "INSERT INTO click_logs (project_id, event_type) VALUES (?, ?)"
  ).run(projectId, eventType);

  const updated = db
    .prepare("SELECT click_count, view_count FROM projects WHERE id = ?")
    .get(projectId) as { click_count: number; view_count: number };

  return {
    click_count: Number(updated.click_count),
    view_count: Number(updated.view_count),
  };
}

export function getSiteSettings(): SiteSettings {
  const db = getDb();
  const rows = db
    .prepare("SELECT key, value FROM site_settings")
    .all() as unknown as Array<{ key: string; value: string }>;

  const map: Record<string, string> = { ...DEFAULT_SITE_SETTINGS };
  for (const row of rows) {
    map[String(row.key)] = String(row.value);
  }

  return {
    site_name: map.site_name || DEFAULT_SITE_SETTINGS.site_name,
    site_tagline: map.site_tagline ?? "",
    hero_title: map.hero_title || DEFAULT_SITE_SETTINGS.hero_title,
    hero_description: map.hero_description ?? "",
    owner_name: map.owner_name || DEFAULT_SITE_SETTINGS.owner_name,
    contact_email: map.contact_email ?? "",
    whatsapp_url: map.whatsapp_url ?? "",
    github_url: map.github_url ?? "",
    instagram_url: map.instagram_url ?? "",
    linkedin_url: map.linkedin_url ?? "",
    footer_text: map.footer_text || DEFAULT_SITE_SETTINGS.footer_text,
  };
}

export function updateSiteSettings(settings: SiteSettings): SiteSettings {
  const db = getDb();
  const stmt = db.prepare(
    `INSERT INTO site_settings (key, value, updated_at)
     VALUES (?, ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET
       value = excluded.value,
       updated_at = datetime('now')`
  );

  for (const [key, value] of Object.entries(settings)) {
    stmt.run(key, String(value ?? ""));
  }

  return getSiteSettings();
}

export function getAdminDashboardStats(): DashboardStats {
  const db = getDb();

  const summaryRow = db
    .prepare(
      `SELECT
        COUNT(*) as totalProjects,
        SUM(CASE WHEN is_published = 1 THEN 1 ELSE 0 END) as publishedProjects,
        SUM(CASE WHEN status = 'live' THEN 1 ELSE 0 END) as liveProjects,
        SUM(CASE WHEN status = 'beta' THEN 1 ELSE 0 END) as betaProjects,
        SUM(CASE WHEN status = 'maintenance' THEN 1 ELSE 0 END) as maintenanceProjects,
        COALESCE(SUM(click_count), 0) as totalClicks,
        COALESCE(SUM(view_count), 0) as totalViews
       FROM projects`
    )
    .get() as Record<string, number | null>;

  const topRows = db
    .prepare(
      `SELECT id, title, category, status, click_count, view_count, url
       FROM projects
       ORDER BY click_count DESC, view_count DESC, id ASC
       LIMIT 6`
    )
    .all() as unknown as Array<{
    id: number;
    title: string;
    category: string;
    status: string;
    click_count: number;
    view_count: number;
    url: string;
  }>;

  const recentRows = db
    .prepare(
      `SELECT * FROM projects
       ORDER BY updated_at DESC, id DESC
       LIMIT 5`
    )
    .all() as unknown as RawProjectRow[];

  // Statistik 7 hari terakhir (termasuk hari ini)
  const dailyRows = db
    .prepare(
      `SELECT
         date(created_at) as day,
         SUM(CASE WHEN event_type = 'visit' THEN 1 ELSE 0 END) as visits,
         SUM(CASE WHEN event_type = 'modal_open' THEN 1 ELSE 0 END) as opens
       FROM click_logs
       WHERE created_at >= datetime('now', '-6 days', 'start of day')
       GROUP BY date(created_at)
       ORDER BY day ASC`
    )
    .all() as unknown as Array<{
    day: string;
    visits: number;
    opens: number;
  }>;

  const dailyMap = new Map<string, { visits: number; opens: number }>();
  for (const row of dailyRows) {
    dailyMap.set(String(row.day), {
      visits: Number(row.visits || 0),
      opens: Number(row.opens || 0),
    });
  }

  const dayNames = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  const dailyActivity: DailyClickPoint[] = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i)
    );
    const isoDate = d.toISOString().slice(0, 10);
    const label = `${dayNames[d.getUTCDay()]} ${d.getUTCDate()}`;
    const entry = dailyMap.get(isoDate) ?? { visits: 0, opens: 0 };
    dailyActivity.push({
      date: isoDate,
      label,
      visits: entry.visits,
      opens: entry.opens,
    });
  }

  return {
    totalProjects: Number(summaryRow.totalProjects || 0),
    publishedProjects: Number(summaryRow.publishedProjects || 0),
    liveProjects: Number(summaryRow.liveProjects || 0),
    betaProjects: Number(summaryRow.betaProjects || 0),
    maintenanceProjects: Number(summaryRow.maintenanceProjects || 0),
    totalClicks: Number(summaryRow.totalClicks || 0),
    totalViews: Number(summaryRow.totalViews || 0),
    topProjects: topRows.map((r) => ({
      id: Number(r.id),
      title: String(r.title),
      category: String(r.category),
      status: normalizeStatus(String(r.status)),
      click_count: Number(r.click_count || 0),
      view_count: Number(r.view_count || 0),
      url: String(r.url),
    })),
    dailyActivity,
    recentProjects: recentRows.map(toPlainProject),
  };
}

export function getAdminByUsername(
  username: string
): { id: number; username: string; password_hash: string } | null {
  const db = getDb();
  const row = db
    .prepare(
      "SELECT id, username, password_hash FROM admin_users WHERE username = ?"
    )
    .get(username) as
    | { id: number; username: string; password_hash: string }
    | undefined;
  if (!row) return null;
  return {
    id: Number(row.id),
    username: String(row.username),
    password_hash: String(row.password_hash),
  };
}

export function getAdminById(
  id: number
): { id: number; username: string; password_hash: string } | null {
  const db = getDb();
  const row = db
    .prepare("SELECT id, username, password_hash FROM admin_users WHERE id = ?")
    .get(id) as
    | { id: number; username: string; password_hash: string }
    | undefined;
  if (!row) return null;
  return {
    id: Number(row.id),
    username: String(row.username),
    password_hash: String(row.password_hash),
  };
}

export function updateAdminPassword(id: number, newPasswordHash: string): void {
  const db = getDb();
  db.prepare(
    "UPDATE admin_users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(newPasswordHash, id);
}

export function getNextSortOrder(): number {
  const db = getDb();
  const row = db
    .prepare("SELECT COALESCE(MAX(sort_order), 0) as maxOrder FROM projects")
    .get() as { maxOrder: number } | undefined;
  return Number(row?.maxOrder ?? 0) + 1;
}

export function getDistinctCategories(): string[] {
  const db = getDb();
  const rows = db
    .prepare(
      "SELECT DISTINCT category FROM projects WHERE TRIM(category) != '' ORDER BY category ASC"
    )
    .all() as unknown as Array<{ category: string }>;
  return rows.map((r) => String(r.category));
}
