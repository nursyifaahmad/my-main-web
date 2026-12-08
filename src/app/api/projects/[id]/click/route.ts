import { NextResponse } from "next/server";
import { recordProjectEvent } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const projectId = Number.parseInt(id, 10);
    if (!Number.isInteger(projectId) || projectId <= 0) {
      return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
    }

    let eventType: "visit" | "modal_open" = "visit";
    try {
      const body = (await request.json()) as { type?: string };
      if (body?.type === "modal_open") {
        eventType = "modal_open";
      }
    } catch {
      // Body kosong diperbolehkan, default "visit"
    }

    const updated = recordProjectEvent(projectId, eventType);
    if (!updated) {
      return NextResponse.json(
        { error: "Website tidak ditemukan" },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, ...updated });
  } catch (error) {
    console.error("[api/projects/click] POST error:", error);
    return NextResponse.json(
      { error: "Gagal mencatat statistik kunjungan" },
      { status: 500 }
    );
  }
}
