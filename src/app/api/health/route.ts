import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = getDb();
    db.prepare("SELECT 1 as ok").get();
    return NextResponse.json({
      status: "ok",
      service: "nursyifa-project",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[health] Error:", error);
    return NextResponse.json(
      { status: "error", message: "Database tidak dapat diakses" },
      { status: 500 }
    );
  }
}
