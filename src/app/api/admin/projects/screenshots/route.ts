import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  assertSafePublicUrl,
  captureDualThumbnailsLocally,
  SsrfBlockedError,
} from "@/lib/site-analyzer";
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

    await assertSafePublicUrl(parsed.data.url);

    const captured = await captureDualThumbnailsLocally(
      parsed.data.url,
      "",
      true
    );

    if (!captured.thumbnail_url && !captured.mobile_thumbnail_url) {
      return NextResponse.json(
        {
          error:
            "Gagal mengambil screenshot otomatis dari URL tersebut. Silakan coba lagi atau unggah gambar secara manual.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      thumbnail_url: captured.thumbnail_url,
      thumbnail_source: captured.thumbnail_source,
      mobile_thumbnail_url: captured.mobile_thumbnail_url,
      mobile_thumbnail_source: captured.mobile_thumbnail_source,
    });
  } catch (error) {
    if (error instanceof SsrfBlockedError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("[api/admin/projects/screenshots] POST error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil screenshot Desktop & Smartphone." },
      { status: 500 }
    );
  }
}
