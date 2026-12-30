import { AI_PROVIDER_PRESETS, isValidAiProvider } from "./ai-presets";
import { getDb } from "./db";
import { decryptSecret, encryptSecret, maskApiKey } from "./secret-crypto";
import type { AiProvider, AiSettingsPublic } from "./types";

const AI_SETTING_KEYS = [
  "ai_provider",
  "ai_model",
  "ai_api_key_enc",
  "ai_base_url",
  "ai_auto_screenshot",
] as const;

export interface ResolvedAiConfig {
  provider: AiProvider;
  model: string;
  apiKey: string;
  baseUrl: string;
  autoScreenshot: boolean;
  source: "database" | "env" | "none";
}

function readRawAiSettingsFromDb(): Record<string, string> {
  const db = getDb();
  const placeholders = AI_SETTING_KEYS.map(() => "?").join(", ");
  const rows = db
    .prepare(
      `SELECT key, value FROM site_settings WHERE key IN (${placeholders})`
    )
    .all(...AI_SETTING_KEYS) as unknown as Array<{ key: string; value: string }>;

  const result: Record<string, string> = {};
  for (const row of rows) {
    result[String(row.key)] = String(row.value);
  }
  return result;
}

export function getAiConfigResolved(): ResolvedAiConfig {
  const dbMap = readRawAiSettingsFromDb();

  const envProviderRaw = (process.env.AI_PROVIDER || "").trim().toLowerCase();
  const dbProviderRaw = (dbMap.ai_provider || "").trim().toLowerCase();

  let provider: AiProvider = "gemini";
  if (isValidAiProvider(dbProviderRaw)) {
    provider = dbProviderRaw;
  } else if (isValidAiProvider(envProviderRaw)) {
    provider = envProviderRaw;
  }

  const preset = AI_PROVIDER_PRESETS[provider];

  const dbApiKey = decryptSecret(dbMap.ai_api_key_enc);
  const envApiKey = (process.env.AI_API_KEY || "").trim();

  let apiKey = "";
  let source: "database" | "env" | "none" = "none";
  if (dbApiKey) {
    apiKey = dbApiKey;
    source = "database";
  } else if (envApiKey) {
    apiKey = envApiKey;
    source = "env";
  }

  const model =
    (dbMap.ai_model || "").trim() ||
    (process.env.AI_MODEL || "").trim() ||
    preset.defaultModel;

  const baseUrl =
    (dbMap.ai_base_url || "").trim() ||
    (process.env.AI_BASE_URL || "").trim() ||
    "";

  const autoScreenshot =
    dbMap.ai_auto_screenshot !== undefined
      ? dbMap.ai_auto_screenshot !== "0"
      : true;

  return {
    provider,
    model,
    apiKey,
    baseUrl,
    autoScreenshot,
    source,
  };
}

export function getAiSettingsPublic(): AiSettingsPublic {
  const resolved = getAiConfigResolved();
  return {
    provider: resolved.provider,
    model: resolved.model,
    base_url: resolved.baseUrl,
    auto_screenshot: resolved.autoScreenshot,
    has_api_key: Boolean(resolved.apiKey),
    api_key_masked: resolved.apiKey ? maskApiKey(resolved.apiKey) : "",
    source: resolved.source,
  };
}

export interface SaveAiSettingsInput {
  provider: AiProvider;
  model: string;
  api_key?: string;
  clear_api_key?: boolean;
  base_url?: string;
  auto_screenshot?: boolean;
}

export function saveAiSettings(input: SaveAiSettingsInput): AiSettingsPublic {
  const db = getDb();
  const preset = AI_PROVIDER_PRESETS[input.provider];
  const normalizedModel = input.model.trim() || preset.defaultModel;
  const normalizedBaseUrl = (input.base_url || "").trim().replace(/\/+$/, "");

  const upsert = db.prepare(
    `INSERT INTO site_settings (key, value, updated_at)
     VALUES (?, ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET
       value = excluded.value,
       updated_at = datetime('now')`
  );

  upsert.run("ai_provider", input.provider);
  upsert.run("ai_model", normalizedModel);
  upsert.run("ai_base_url", normalizedBaseUrl);
  upsert.run("ai_auto_screenshot", input.auto_screenshot === false ? "0" : "1");

  if (input.clear_api_key) {
    db.prepare("DELETE FROM site_settings WHERE key = 'ai_api_key_enc'").run();
  } else if (input.api_key && input.api_key.trim().length > 0) {
    const encrypted = encryptSecret(input.api_key.trim());
    upsert.run("ai_api_key_enc", encrypted);
  }

  return getAiSettingsPublic();
}
