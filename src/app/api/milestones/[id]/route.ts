import { NextRequest, NextResponse } from "next/server";
import { deleteMilestone, updateMilestone } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const updated = updateMilestone(id, {
      title: body.title,
      targetDate: body.targetDate,
      status: body.status,
      description: body.description,
    });

    if (!updated) {
      return NextResponse.json({ error: "Jalon introuvable" }, { status: 404 });
    }
    return NextResponse.json({ milestone: updated });
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to update milestone", details: String(err) },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const deleted = deleteMilestone(id);
  if (!deleted) {
    return NextResponse.json({ error: "Jalon introuvable" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
