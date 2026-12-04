import { NextRequest, NextResponse } from "next/server";
import { apiError, enforceRateLimit, parseJsonBody } from "@/lib/api-utils";
import { ensureWeekDaysGenerated } from "@/lib/roadmap";
import { RoadmapWeekRequestSchema } from "@/lib/schemas";

/**
 * Lazy-generates daily tasks for a requested week index so initial onboarding
 * remains fast even for 12-month roadmaps.
 */
export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, "roadmap-week", 30, 60_000);
  if (limited) return limited;

  const parsed = await parseJsonBody(
    req,
    RoadmapWeekRequestSchema,
    "Valid roadmap payload is required"
  );
  if (!parsed.ok) return parsed.response;

  try {
    const { roadmap, monthIndex, weekIndex } = parsed.data;
    const updated = ensureWeekDaysGenerated(roadmap, monthIndex, weekIndex);
    return NextResponse.json({ roadmap: updated }, { status: 200 });
  } catch {
    return apiError("Could not generate week tasks right now.", 500);
  }
}
