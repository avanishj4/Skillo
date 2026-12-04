import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { ensureWeekDaysGenerated } from "@/lib/roadmap";
import { RoadmapWeekRequestSchema } from "@/lib/schemas";

/**
 * Lazy-generates daily tasks for a requested week index so initial onboarding
 * remains fast even for 12-month roadmaps.
 */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rate = checkRateLimit(`roadmap-week:${ip}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = RoadmapWeekRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Valid roadmap payload is required" },
      { status: 400 }
    );
  }

  try {
    const { roadmap, monthIndex, weekIndex } = parsed.data;
    const updated = ensureWeekDaysGenerated(roadmap, monthIndex, weekIndex);
    return NextResponse.json({ roadmap: updated }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Could not generate week tasks right now." },
      { status: 500 }
    );
  }
}
