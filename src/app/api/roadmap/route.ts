import { NextResponse } from "next/server";
import { getRoadmapSnapshot } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const snapshot = getRoadmapSnapshot();
    return NextResponse.json(snapshot);
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to load roadmap snapshot", details: String(err) },
      { status: 500 }
    );
  }
}
