import { NextResponse } from "next/server";
import { AI_PROVIDER_PRESETS } from "@/lib/ai-presets";
import { listAvailableModels } from "@/lib/ai-provider";
import { getAiConfigResolved, type ResolvedAiConfig } from "@/lib/ai-settings";
import { getAdminSession } from "@/lib/auth";
import { aiSettingsInputSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Tidak terautentikasi" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const saved = getAiConfigResolved();

    let resolvedConfig: ResolvedAiConfig = saved;
    if (body && typeof body === "object" && "provider" in body) {
      const parsed = aiSettingsInputSchema
        .partial({ model: true })
        .safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error:
              parsed.error.issues[0]?.message ||
              "Data konfigurasi AI tidak valid",
          },
          { status: 400 }
        );
      }

      const preset = AI_PROVIDER_PRESETS[parsed.data.provider];
      const candidateKey = parsed.data.clear_api_key
        ? ""
        : (parsed.data.api_key || "").trim() || saved.apiKey;

      resolvedConfig = {
        provider: parsed.data.provider,
        model: (parsed.data.model || "").trim() || preset.defaultModel,
        apiKey: candidateKey,
        baseUrl: (parsed.data.base_url || "").trim(),
        autoScreenshot: parsed.data.auto_screenshot ?? saved.autoScreenshot,
        source: (parsed.data.api_key || "").trim() ? "database" : saved.source,
      };
    }

    if (!resolvedConfig.apiKey) {
      return NextResponse.json(
        {
          error:
            "API Key belum diisi. Masukkan API Key terlebih dahulu untuk memuat daftar model.",
        },
        { status: 400 }
      );
    }

    const result = await listAvailableModels(resolvedConfig);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Gagal mengambil daftar model dari provider AI";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
