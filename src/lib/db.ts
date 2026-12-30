import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { seedIfEmpty } from "./seed";

export function getDataDir(): string {
  return path.resolve(process.cwd(), process.env.DATA_DIR || "./data");
}

export function getUploadsDir(): string {
  return path.join(getDataDir(), "uploads");
}

const globalForDb = globalThis as unknown as {
  __nursyifaDb?: DatabaseSync;
};

function initializeSchema(db: DatabaseSync): void {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      tagline TEXT NOT NULL DEFAULT '',
      summary TEXT NOT NULL,
      url TEXT NOT NULL,
      thumbnail_url TEXT NOT NULL DEFAULT '',
      mobile_thumbnail_url TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'Web App',
      status TEXT NOT NULL DEFAULT 'live',
      tech_stack TEXT NOT NULL DEFAULT '[]',
      featured INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      click_count INTEGER NOT NULL DEFAULT 0,
      view_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS click_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      event_type TEXT NOT NULL DEFAULT 'visit',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_projects_published_order
      ON projects (is_published, featured DESC, sort_order ASC, id DESC);

    CREATE INDEX IF NOT EXISTS idx_click_logs_project_id
      ON click_logs (project_id);

    CREATE INDEX IF NOT EXISTS idx_click_logs_created_at
      ON click_logs (created_at);
  `);

  // Migrasi otomatis aman (idempoten) untuk database lama yang belum memiliki mobile_thumbnail_url
  const projectColumns = db
    .prepare("PRAGMA table_info(projects)")
    .all() as unknown as Array<{ name: string }>;
  if (!projectColumns.some((col) => String(col.name) === "mobile_thumbnail_url")) {
    db.exec(
      "ALTER TABLE projects ADD COLUMN mobile_thumbnail_url TEXT NOT NULL DEFAULT ''"
    );
  }
}

export function getDb(): DatabaseSync {
  if (globalForDb.__nursyifaDb) {
    return globalForDb.__nursyifaDb;
  }

  const dataDir = getDataDir();
  const uploadsDir = getUploadsDir();
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(uploadsDir, { recursive: true });

  const dbPath = path.join(dataDir, "nursyifa.db");
  const db = new DatabaseSync(dbPath);

  initializeSchema(db);
  seedIfEmpty(db);

  globalForDb.__nursyifaDb = db;
  return db;
}
