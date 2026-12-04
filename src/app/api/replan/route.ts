import { NextRequest, NextResponse } from "next/server";
import { apiError, enforceRateLimit, parseJsonBody } from "@/lib/api-utils";
import { replanDiff } from "@/lib/gemini";
import { ReplanRequestSchema } from "@/lib/schemas";
import type {
  MatchedOpportunity,
  StudentProfile,
  VerificationLog,
  WeeklySprint,
} from "@/lib/types";

export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, "replan", 20, 60_000);
  if (limited) return limited;

  const parsed = await parseJsonBody(
    req,
    ReplanRequestSchema,
    "profile, currentSprint, and non-empty constraint (max 600 chars) are required"
  );
  if (!parsed.ok) return parsed.response;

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
    return apiError("Could not update your plan right now. Please try again.", 500);
  }
}
