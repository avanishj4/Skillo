import { NextRequest, NextResponse } from "next/server";
import { replanDiff } from "@/lib/gemini";
import type { ReplanRequest } from "@/lib/types";

export async function POST(req: NextRequest) {
  let body: Partial<ReplanRequest>;
  try {
    body = (await req.json()) as Partial<ReplanRequest>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (
    !body.profile ||
    !body.currentSprint ||
    typeof body.constraint !== "string" ||
    !body.constraint.trim()
  ) {
    return NextResponse.json(
      { error: "profile, currentSprint, and non-empty constraint are required" },
      { status: 400 }
    );
  }

  const result = await replanDiff({
    profile: body.profile,
    currentSprint: body.currentSprint,
    constraint: body.constraint.trim(),
    mode: body.mode,
    pinnedOpportunity: body.pinnedOpportunity,
    latestVerification: body.latestVerification,
  });

  return NextResponse.json(result, { status: 200 });
}
