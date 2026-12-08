import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getSiteSettings, updateSiteSettings } from "@/lib/queries";
import { siteSettingsSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Tidak terautentikasi" }, { status: 401 });
  }

  try {
    const settings = getSiteSettings();
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("[api/admin/settings] GET error:", error);
    return NextResponse.json(
      { error: "Gagal memuat pengaturan situs" },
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
    const parsed = siteSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Data pengaturan tidak valid",
        },
        { status: 400 }
      );
    }

    const updated = updateSiteSettings(parsed.data);
    revalidatePath("/");
    return NextResponse.json({ settings: updated });
  } catch (error) {
    console.error("[api/admin/settings] PUT error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan pengaturan situs" },
      { status: 500 }
    );
  }
}
