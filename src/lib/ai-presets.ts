import type { AiProvider, AiProviderPreset } from "./types";

export const AI_PROVIDER_PRESETS: Record<AiProvider, AiProviderPreset> = {
  gemini: {
    id: "gemini",
    label: "Google Gemini (Rekomendasi)",
    defaultModel: "gemini-3.8-flash",
    suggestedModels: [
      "gemini-3.8-flash",
      "gemini-3.5-flash-lite",
      "gemini-helium",
    ],
    defaultBaseUrl: "https://generativelanguage.googleapis.com/v1beta",
    keyUrl: "https://aistudio.google.com/apikey",
    keyHint: "AIza... atau AQ....",
  },
  openai: {
    id: "openai",
    label: "OpenAI (ChatGPT)",
    defaultModel: "gpt-4o-mini",
    suggestedModels: ["gpt-4o-mini", "gpt-4.1-mini", "gpt-4.1-nano"],
    defaultBaseUrl: "https://api.openai.com/v1",
    keyUrl: "https://platform.openai.com/api-keys",
    keyHint: "sk-...",
  },
  groq: {
    id: "groq",
    label: "Groq (Cepat & Gratis)",
    defaultModel: "llama-3.3-70b-versatile",
    suggestedModels: ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"],
    defaultBaseUrl: "https://api.groq.com/openai/v1",
    keyUrl: "https://console.groq.com/keys",
    keyHint: "gsk_...",
  },
  openrouter: {
    id: "openrouter",
    label: "OpenRouter (Multi-Model)",
    defaultModel: "google/gemini-2.0-flash-001",
    suggestedModels: [
      "google/gemini-2.0-flash-001",
      "openai/gpt-4o-mini",
      "meta-llama/llama-3.3-70b-instruct:free",
    ],
    defaultBaseUrl: "https://openrouter.ai/api/v1",
    keyUrl: "https://openrouter.ai/keys",
    keyHint: "sk-or-v1-...",
  },
};

export const AI_PROVIDER_LIST: AiProviderPreset[] = [
  AI_PROVIDER_PRESETS.gemini,
  AI_PROVIDER_PRESETS.groq,
  AI_PROVIDER_PRESETS.openai,
  AI_PROVIDER_PRESETS.openrouter,
];

export function isValidAiProvider(value: string): value is AiProvider {
  return (
    value === "gemini" ||
    value === "openai" ||
    value === "groq" ||
    value === "openrouter"
  );
}
