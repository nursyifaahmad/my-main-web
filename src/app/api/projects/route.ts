import { NextResponse } from "next/server";
import { getPublishedProjects, getSiteSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const projects = getPublishedProjects();
    const settings = getSiteSettings();
    return NextResponse.json({ projects, settings });
  } catch (error) {
    console.error("[api/projects] GET error:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar website" },
      { status: 500 }
    );
  }
}
