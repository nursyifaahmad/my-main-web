import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { createProject, getAllProjects } from "@/lib/queries";
import { projectInputSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Tidak terautentikasi" }, { status: 401 });
  }

  try {
    const projects = getAllProjects();
    return NextResponse.json({ projects });
  } catch (error) {
    console.error("[api/admin/projects] GET error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data website" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Tidak terautentikasi" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = projectInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Data website tidak valid",
        },
        { status: 400 }
      );
    }

    const project = createProject(parsed.data);
    revalidatePath("/");
    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    console.error("[api/admin/projects] POST error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan data website baru" },
      { status: 500 }
    );
  }
}
