import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getUploadsDir } from "@/lib/db";

export const dynamic = "force-dynamic";

const SAFE_FILENAME_REGEX = /^[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp|gif)$/i;

const MIME_MAP: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;

  if (!filename || !SAFE_FILENAME_REGEX.test(filename)) {
    return NextResponse.json(
      { error: "Nama file tidak valid" },
      { status: 400 }
    );
  }

  const uploadsDir = getUploadsDir();
  const safePath = path.join(uploadsDir, path.basename(filename));

  if (!safePath.startsWith(uploadsDir) || !fs.existsSync(safePath)) {
    return NextResponse.json(
      { error: "Gambar tidak ditemukan" },
      { status: 404 }
    );
  }

  try {
    const ext = path.extname(filename).toLowerCase();
    const contentType = MIME_MAP[ext] || "application/octet-stream";
    const fileBuffer = fs.readFileSync(safePath);

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[api/uploads] GET error:", error);
    return NextResponse.json(
      { error: "Gagal membaca file gambar" },
      { status: 500 }
    );
  }
}
