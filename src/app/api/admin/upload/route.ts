import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getUploadsDir } from "@/lib/db";
import { validateImageMagicBytes } from "@/lib/validation";

export const dynamic = "force-dynamic";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Tidak terautentikasi" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "File gambar tidak ditemukan" },
        { status: 400 }
      );
    }

    if (file.size <= 0) {
      return NextResponse.json(
        { error: "File gambar kosong" },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Ukuran gambar maksimal 5 MB" },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const validated = validateImageMagicBytes(buffer);

    if (!validated) {
      return NextResponse.json(
        {
          error:
            "Format gambar tidak didukung. Gunakan PNG, JPG, WebP, atau GIF.",
        },
        { status: 400 }
      );
    }

    const uploadsDir = getUploadsDir();
    fs.mkdirSync(uploadsDir, { recursive: true });

    const filename = `thumb-${Date.now()}-${randomBytes(4).toString("hex")}.${validated.ext}`;
    const targetPath = path.join(uploadsDir, filename);
    fs.writeFileSync(targetPath, buffer);

    return NextResponse.json(
      {
        ok: true,
        url: `/api/uploads/${filename}`,
        filename,
        size: buffer.length,
        mime: validated.mime,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[api/admin/upload] POST error:", error);
    return NextResponse.json(
      { error: "Gagal mengunggah gambar" },
      { status: 500 }
    );
  }
}
