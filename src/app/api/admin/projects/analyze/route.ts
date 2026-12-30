import { NextResponse } from "next/server";
import { analyzeWebsiteWithAi } from "@/lib/ai-provider";
import { getAiConfigResolved } from "@/lib/ai-settings";
import { getAdminSession } from "@/lib/auth";
import { getDistinctCategories, getNextSortOrder } from "@/lib/queries";
import {
  captureThumbnailLocally,
  fetchWebsiteSnapshot,
  SsrfBlockedError,
} from "@/lib/site-analyzer";
import type { WebsiteAnalysisResult } from "@/lib/types";
import { analyzeUrlSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Tidak terautentikasi" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = analyzeUrlSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "URL website tidak valid",
        },
        { status: 400 }
      );
    }

    const aiConfig = getAiConfigResolved();
    const snapshot = await fetchWebsiteSnapshot(parsed.data.url);
    const existingCategories = getDistinctCategories();
    const nextSortOrder = getNextSortOrder();

    // Jalankan pengambilan thumbnail & analisis AI secara paralel agar respons cepat
    const [thumbnail, analyzed] = await Promise.all([
      captureThumbnailLocally(
        snapshot.ogImage,
        snapshot.finalUrl,
        aiConfig.autoScreenshot
      ),
      analyzeWebsiteWithAi(snapshot, aiConfig, existingCategories),
    ]);

    const warnings = [...analyzed.warnings];
    if (thumbnail.source === "none") {
      warnings.push(
        "Thumbnail tidak dapat diambil otomatis; Anda dapat mengunggah gambar secara manual."
      );
    }

    const result: WebsiteAnalysisResult = {
      title: analyzed.title,
      url: snapshot.finalUrl,
      tagline: analyzed.tagline,
      summary: analyzed.summary,
      thumbnail_url: thumbnail.thumbnail_url,
      category: analyzed.category,
      status: analyzed.status,
      sort_order: nextSortOrder,
      tech_stack: analyzed.tech_stack,
      featured: analyzed.featured,
      is_published: true,
      meta: {
        used_ai: analyzed.usedAi,
        provider_label: analyzed.providerLabel,
        model: analyzed.model,
        thumbnail_source: thumbnail.source,
        http_status: snapshot.httpStatus,
        warnings,
      },
    };

    return NextResponse.json({ result });
  } catch (error) {
    if (error instanceof SsrfBlockedError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("[api/admin/projects/analyze] POST error:", error);
    return NextResponse.json(
      { error: "Gagal menganalisis website. Coba lagi beberapa saat." },
      { status: 500 }
    );
  }
}
