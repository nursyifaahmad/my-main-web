import { NextResponse } from "next/server";
import { getAiSettingsPublic, saveAiSettings } from "@/lib/ai-settings";
import { getAdminSession } from "@/lib/auth";
import { aiSettingsInputSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Tidak terautentikasi" }, { status: 401 });
  }

  try {
    const settings = getAiSettingsPublic();
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("[api/admin/ai-settings] GET error:", error);
    return NextResponse.json(
      { error: "Gagal memuat konfigurasi AI" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Tidak terautentikasi" }, { status: 401 });
  }

  try {
    const body = await request.json();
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

    const settings = saveAiSettings(parsed.data);
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("[api/admin/ai-settings] PUT error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan konfigurasi AI" },
      { status: 500 }
    );
  }
}
