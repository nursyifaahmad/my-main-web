import { NextResponse } from "next/server";
import {
  attachSessionCookie,
  checkLoginRateLimit,
  clearLoginAttempts,
  getClientIp,
  recordFailedLogin,
  verifyPassword,
} from "@/lib/auth";
import { getAdminByUsername } from "@/lib/queries";
import { loginSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkLoginRateLimit(ip);
    if (!rate.allowed) {
      const minutes = Math.max(1, Math.ceil(rate.retryAfterSeconds / 60));
      return NextResponse.json(
        {
          error: `Terlalu banyak percobaan login gagal. Coba lagi dalam ${minutes} menit.`,
        },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data login tidak valid" },
        { status: 400 }
      );
    }

    const admin = getAdminByUsername(parsed.data.username);
    if (!admin || !verifyPassword(parsed.data.password, admin.password_hash)) {
      recordFailedLogin(ip);
      return NextResponse.json(
        { error: "Username atau password salah" },
        { status: 401 }
      );
    }

    clearLoginAttempts(ip);

    const response = NextResponse.json({
      ok: true,
      user: { id: admin.id, username: admin.username },
    });
    return attachSessionCookie(
      response,
      { id: admin.id, username: admin.username },
      request
    );
  } catch (error) {
    console.error("[api/auth/login] POST error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memproses login" },
      { status: 500 }
    );
  }
}
