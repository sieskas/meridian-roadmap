import { NextRequest, NextResponse } from "next/server";
import { createProject, getRoadmapSnapshot } from "@/lib/queries";
import { addDays, getTodayIso } from "@/lib/date-utils";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const snapshot = getRoadmapSnapshot();
    return NextResponse.json({ projects: snapshot.projects });
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to list projects", details: String(err) },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body?.name || typeof body.name !== "string" || !body.name.trim()) {
      return NextResponse.json(
        { error: "Le champ 'name' est requis." },
        { status: 400 }
      );
    }

    const today = getTodayIso();
    const startDate =
      typeof body.startDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.startDate)
        ? body.startDate
        : today;
    const targetDate =
      typeof body.targetDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.targetDate)
        ? body.targetDate
        : addDays(startDate, 30);

    if (targetDate < startDate) {
      return NextResponse.json(
        { error: "La date cible doit être postérieure ou égale à la date de début." },
        { status: 400 }
      );
    }

    const project = createProject({
      name: body.name,
      slug: body.slug,
      summary: body.summary,
      status: body.status,
      health: body.health,
      priority: body.priority,
      color: body.color,
      lead: body.lead,
      startDate,
      targetDate,
      progress: typeof body.progress === "number" ? body.progress : 0,
      tags: Array.isArray(body.tags) ? body.tags : [],
      milestones: Array.isArray(body.milestones) ? body.milestones : [],
    });

    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to create project", details: String(err) },
      { status: 500 }
    );
  }
}
