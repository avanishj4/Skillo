import { NextRequest, NextResponse } from "next/server";
import { replanDiff } from "@/lib/gemini";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { ReplanRequestSchema } from "@/lib/schemas";
import type {
  MatchedOpportunity,
  StudentProfile,
  VerificationLog,
  WeeklySprint,
} from "@/lib/types";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rate = checkRateLimit(`replan:${ip}`, 20, 60_000);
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

  const parsed = ReplanRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          "profile, currentSprint, and non-empty constraint (max 600 chars) are required",
      },
      { status: 400 }
    );
  }

  try {
    const body = parsed.data;
    const result = await replanDiff({
      profile: body.profile as StudentProfile,
      currentSprint: body.currentSprint as WeeklySprint,
      constraint: body.constraint,
      mode: body.mode,
      pinnedOpportunity: body.pinnedOpportunity as
        | MatchedOpportunity
        | undefined,
      latestVerification: body.latestVerification as
        | VerificationLog
        | null
        | undefined,
    });

    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Could not update your plan right now. Please try again." },
      { status: 500 }
    );
  }
}
