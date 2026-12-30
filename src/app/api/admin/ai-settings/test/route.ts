import { NextResponse } from "next/server";
import { AI_PROVIDER_PRESETS } from "@/lib/ai-presets";
import { testAiConnection } from "@/lib/ai-provider";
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

    let testConfig: ResolvedAiConfig = saved;
    if (body && typeof body === "object" && "provider" in body) {
      const parsed = aiSettingsInputSchema.safeParse(body);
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
        : parsed.data.api_key.trim() || saved.apiKey;

      testConfig = {
        provider: parsed.data.provider,
        model: parsed.data.model.trim() || preset.defaultModel,
        apiKey: candidateKey,
        baseUrl: parsed.data.base_url.trim(),
        autoScreenshot: parsed.data.auto_screenshot,
        source: parsed.data.api_key.trim() ? "database" : saved.source,
      };
    }

    if (!testConfig.apiKey) {
      return NextResponse.json(
        {
          error:
            "API Key belum diisi. Masukkan API Key terlebih dahulu untuk menguji koneksi.",
        },
        { status: 400 }
      );
    }

    const result = await testAiConnection(testConfig);
    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menguji koneksi AI";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
