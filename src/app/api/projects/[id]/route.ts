import { NextRequest, NextResponse } from "next/server";
import { deleteProject, getProjectById, updateProject } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const project = getProjectById(id);
  if (!project) {
    return NextResponse.json({ error: "Projet introuvable" }, { status: 404 });
  }
  return NextResponse.json({ project });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();

    if (body.startDate && body.targetDate && body.targetDate < body.startDate) {
      return NextResponse.json(
        { error: "La date cible doit être postérieure ou égale à la date de début." },
        { status: 400 }
      );
    }

    const updated = updateProject(id, {
      name: body.name,
      summary: body.summary,
      status: body.status,
      health: body.health,
      priority: body.priority,
      color: body.color,
      lead: body.lead,
      startDate: body.startDate,
      targetDate: body.targetDate,
      progress: typeof body.progress === "number" ? body.progress : undefined,
      autoProgress: typeof body.autoProgress === "boolean" ? body.autoProgress : undefined,
      tags: Array.isArray(body.tags) ? body.tags : undefined,
      sortOrder: typeof body.sortOrder === "number" ? body.sortOrder : undefined,
    });

    if (!updated) {
      return NextResponse.json({ error: "Projet introuvable" }, { status: 404 });
    }
    return NextResponse.json({ project: updated });
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to update project", details: String(err) },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const deleted = deleteProject(id);
  if (!deleted) {
    return NextResponse.json({ error: "Projet introuvable" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
