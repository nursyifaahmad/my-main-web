import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  deleteProject,
  getProjectById,
  updateProject,
} from "@/lib/queries";
import { projectPatchSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

function parseId(raw: string): number | null {
  const num = Number.parseInt(raw, 10);
  return Number.isInteger(num) && num > 0 ? num : null;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Tidak terautentikasi" }, { status: 401 });
  }

  const { id } = await context.params;
  const projectId = parseId(id);
  if (!projectId) {
    return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
  }

  const project = getProjectById(projectId);
  if (!project) {
    return NextResponse.json(
      { error: "Website tidak ditemukan" },
      { status: 404 }
    );
  }

  return NextResponse.json({ project });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Tidak terautentikasi" }, { status: 401 });
  }

  const { id } = await context.params;
  const projectId = parseId(id);
  if (!projectId) {
    return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = projectPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Data pembaruan tidak valid",
        },
        { status: 400 }
      );
    }

    const updated = updateProject(projectId, parsed.data);
    if (!updated) {
      return NextResponse.json(
        { error: "Website tidak ditemukan" },
        { status: 404 }
      );
    }

    revalidatePath("/");
    return NextResponse.json({ project: updated });
  } catch (error) {
    console.error("[api/admin/projects/:id] PATCH error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui data website" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Tidak terautentikasi" }, { status: 401 });
  }

  const { id } = await context.params;
  const projectId = parseId(id);
  if (!projectId) {
    return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
  }

  const deleted = deleteProject(projectId);
  if (!deleted) {
    return NextResponse.json(
      { error: "Website tidak ditemukan" },
      { status: 404 }
    );
  }

  revalidatePath("/");
  return NextResponse.json({ ok: true });
}
