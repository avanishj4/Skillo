import { NextRequest, NextResponse } from "next/server";
import { ensureWeekDaysGenerated } from "@/lib/roadmap";
import { RoadmapSchema } from "@/lib/schemas";

/**
 * Lazy-generates daily tasks for a requested week index so initial onboarding
 * remains fast even for 12-month roadmaps.
 */
export async function POST(req: NextRequest) {
  let body: { roadmap?: unknown; monthIndex?: number; weekIndex?: number };
  try {
    body = (await req.json()) as {
      roadmap?: unknown;
      monthIndex?: number;
      weekIndex?: number;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = RoadmapSchema.safeParse(body.roadmap);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Valid roadmap payload is required" },
      { status: 400 }
    );
  }

  const monthIndex =
    typeof body.monthIndex === "number" ? body.monthIndex : 0;
  const weekIndex = typeof body.weekIndex === "number" ? body.weekIndex : 0;

  const updated = ensureWeekDaysGenerated(parsed.data, monthIndex, weekIndex);
  return NextResponse.json({ roadmap: updated }, { status: 200 });
}
