import { NextRequest, NextResponse } from "next/server";
import { applyAiAgentUpdate, getRoadmapSnapshot } from "@/lib/queries";

export const dynamic = "force-dynamic";

const VALID_STATUS = new Set(["backlog", "planned", "in_progress", "paused", "done", "canceled"]);
const VALID_HEALTH = new Set(["on_track", "at_risk", "off_track"]);
const VALID_MS_STATUS = new Set(["todo", "in_progress", "done"]);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body?.project || typeof body.project !== "string") {
      const available = getRoadmapSnapshot().projects.map((p) => ({
        id: p.id,
        slug: p.slug,
        name: p.name,
      }));
      return NextResponse.json(
        {
          error: "Le champ 'project' (id, slug ou nom) est requis.",
          availableProjects: available,
        },
        { status: 400 }
      );
    }

    if (body.status && !VALID_STATUS.has(body.status)) {
      return NextResponse.json(
        { error: `Statut invalide '${body.status}'. Valeurs: ${[...VALID_STATUS].join(", ")}` },
        { status: 400 }
      );
    }
    if (body.health && !VALID_HEALTH.has(body.health)) {
      return NextResponse.json(
        { error: `Santé invalide '${body.health}'. Valeurs: ${[...VALID_HEALTH].join(", ")}` },
        { status: 400 }
      );
    }
    if (body.milestone?.status && !VALID_MS_STATUS.has(body.milestone.status)) {
      return NextResponse.json(
        { error: `Statut jalon invalide '${body.milestone.status}'. Valeurs: todo, in_progress, done` },
        { status: 400 }
      );
    }

    const result = applyAiAgentUpdate({
      project: body.project,
      author: body.author,
      summary: body.summary,
      details: body.details,
      status: body.status,
      health: body.health,
      progress: typeof body.progress === "number" ? body.progress : undefined,
      startDate: body.startDate,
      targetDate: body.targetDate,
      milestone: body.milestone,
    });

    if (!result) {
      const available = getRoadmapSnapshot().projects.map((p) => ({
        id: p.id,
        slug: p.slug,
        name: p.name,
      }));
      return NextResponse.json(
        {
          error: `Aucun projet trouvé pour '${body.project}'.`,
          availableProjects: available,
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      project: result.project,
      update: result.update,
      milestoneUpdated: result.milestoneUpdated,
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Erreur lors de la mise à jour IA", details: String(err) },
      { status: 500 }
    );
  }
}
