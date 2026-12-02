import { NextRequest, NextResponse } from "next/server";
import hackathonsCache from "@data/hackathons-cache.json";
import { scoreHackathons } from "@/lib/gemini";
import type { MatchedOpportunity, StudentProfile } from "@/lib/types";

export async function GET() {
  const hackathons = (hackathonsCache as MatchedOpportunity[]).map((h) => ({
    ...h,
    source: "cache" as const,
  }));
  return NextResponse.json({ hackathons, mode: "cache" }, { status: 200 });
}

export async function POST(req: NextRequest) {
  let body: { profile?: StudentProfile };
  try {
    body = (await req.json()) as { profile?: StudentProfile };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const hackathons = (hackathonsCache as MatchedOpportunity[]).map((h) => ({
    ...h,
    source: "cache" as const,
  }));

  if (!body.profile) {
    return NextResponse.json({ hackathons, mode: "cache" }, { status: 200 });
  }

  const result = await scoreHackathons(body.profile, hackathons);
  return NextResponse.json(result, { status: 200 });
}
