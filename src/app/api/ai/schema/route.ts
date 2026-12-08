import { NextResponse } from "next/server";
import { getRoadmapSnapshot } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  const snapshot = getRoadmapSnapshot();
  const projects = snapshot.projects.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    status: p.status,
    health: p.health,
    progress: p.progress,
    startDate: p.startDate,
    targetDate: p.targetDate,
  }));

  return NextResponse.json({
    service: "Meridian Local Roadmap API",
    baseUrl: "http://localhost:3456",
    endpoints: [
      {
        method: "GET",
        path: "/api/roadmap",
        description: "Lit toute la roadmap (projets, jalons, updates récents, stats).",
      },
      {
        method: "POST",
        path: "/api/ai/update",
        description: "Met à jour un projet (statut, santé, progression, dates, jalon) et ajoute un log IA.",
        bodyExample: {
          project: "portfolio-v3",
          author: "Claude Code",
          progress: 85,
          health: "on_track",
          summary: "Pipeline MDX terminé et testé",
          details: "Build Next.js OK, flux RSS généré.",
          milestone: {
            title: "Pipeline MDX & RSS",
            status: "done",
          },
        },
      },
      {
        method: "POST",
        path: "/api/projects",
        description: "Crée un nouveau projet sur la frise chronologique.",
      },
    ],
    projects,
  });
}
