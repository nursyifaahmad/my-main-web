import { NextResponse } from "next/server";
import { getAdminSession, hashPassword, verifyPassword } from "@/lib/auth";
import { getAdminById, updateAdminPassword } from "@/lib/queries";
import { changePasswordSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PUT(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Tidak terautentikasi" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Data ganti password tidak valid",
        },
        { status: 400 }
      );
    }

    const admin = getAdminById(session.sub);
    if (!admin) {
      return NextResponse.json(
        { error: "Akun admin tidak ditemukan" },
        { status: 404 }
      );
    }

    if (!verifyPassword(parsed.data.currentPassword, admin.password_hash)) {
      return NextResponse.json(
        { error: "Password saat ini tidak sesuai" },
        { status: 400 }
      );
    }

    const nextHash = hashPassword(parsed.data.newPassword);
    updateAdminPassword(admin.id, nextHash);

    return NextResponse.json({
      ok: true,
      message: "Password admin berhasil diperbarui",
    });
  } catch (error) {
    console.error("[api/auth/password] PUT error:", error);
    return NextResponse.json(
      { error: "Gagal mengganti password admin" },
      { status: 500 }
    );
  }
}
