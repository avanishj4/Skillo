import { NextRequest, NextResponse } from "next/server";
import hackathonsCache from "@data/hackathons-cache.json";
import { apiError, enforceRateLimit, parseJsonBody } from "@/lib/api-utils";
import { scoreHackathons } from "@/lib/gemini";
import { HackathonsRequestSchema } from "@/lib/schemas";
import type { MatchedOpportunity, StudentProfile } from "@/lib/types";

export async function GET() {
  const hackathons = (hackathonsCache as MatchedOpportunity[]).map((h) => ({
    ...h,
    source: "cache" as const,
  }));
  return NextResponse.json({ hackathons, mode: "cache" }, { status: 200 });
}

export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, "hackathons", 30, 60_000);
  if (limited) return limited;

  const parsed = await parseJsonBody(
    req,
    HackathonsRequestSchema,
    "Invalid profile payload."
  );
  if (!parsed.ok) return parsed.response;

  try {
    const hackathons = (hackathonsCache as MatchedOpportunity[]).map((h) => ({
      ...h,
      source: "cache" as const,
    }));

    if (!parsed.data.profile) {
      return NextResponse.json({ hackathons, mode: "cache" }, { status: 200 });
    }

    const result = await scoreHackathons(
      parsed.data.profile as StudentProfile,
      hackathons
    );
    return NextResponse.json(result, { status: 200 });
  } catch {
    return apiError("Could not load hackathons right now.", 500);
  }
}
