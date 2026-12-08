import { NextRequest, NextResponse } from "next/server";
import { createMilestone } from "@/lib/queries";
import { getTodayIso } from "@/lib/date-utils";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    if (!body?.title || typeof body.title !== "string" || !body.title.trim()) {
      return NextResponse.json(
        { error: "Le titre du jalon est requis." },
        { status: 400 }
      );
    }

    const targetDate =
      typeof body.targetDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.targetDate)
        ? body.targetDate
        : getTodayIso();

    const milestone = createMilestone(id, {
      title: body.title,
      targetDate,
      status: body.status,
      description: body.description,
    });

    if (!milestone) {
      return NextResponse.json({ error: "Projet introuvable" }, { status: 404 });
    }
    return NextResponse.json({ milestone }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to create milestone", details: String(err) },
      { status: 500 }
    );
  }
}
