import { NextRequest, NextResponse } from "next/server";
import hackathonsCache from "@data/hackathons-cache.json";
import { scoreHackathons } from "@/lib/gemini";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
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
  const ip = getClientIp(req);
  const rate = checkRateLimit(`hackathons:${ip}`, 30, 60_000);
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

  const parsed = HackathonsRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid profile payload." },
      { status: 400 }
    );
  }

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
    return NextResponse.json(
      { error: "Could not load hackathons right now." },
      { status: 500 }
    );
  }
}
