import { NextRequest, NextResponse } from "next/server";
import { verifyProof } from "@/lib/gemini";
import { inspectRepoForVerification } from "@/lib/github";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { VerifyRequestSchema } from "@/lib/schemas";
import type { StudentProfile, WeeklySprint } from "@/lib/types";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rate = checkRateLimit(`verify:${ip}`, 20, 60_000);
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

  const parsed = VerifyRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          "profile, sprint, milestoneType ('skill'|'project'), proofType ('github'|'text'), and non-empty proofInput are required",
      },
      { status: 400 }
    );
  }

  try {
    const body = parsed.data;
    let repoSnippet: string | undefined;

    if (body.proofType === "github") {
      const inspection = await inspectRepoForVerification(body.proofInput);

      if (
        inspection.status === "INVALID_URL" ||
        inspection.status === "NOT_FOUND" ||
        inspection.status === "RATE_LIMITED"
      ) {
        return NextResponse.json(
          {
            verdict: "NEEDS_WORK",
            feedback: inspection.message,
            radarDelta: {},
            mode: "live",
            precheckStatus: inspection.status,
          },
          { status: 200 }
        );
      }

      if (inspection.status === "NEEDS_WORK") {
        return NextResponse.json(
          {
            verdict: "NEEDS_WORK",
            feedback: inspection.feedback,
            radarDelta: {},
            mode: "live",
            precheckStatus: "NEEDS_WORK",
          },
          { status: 200 }
        );
      }

      const { repoContext } = inspection;
      const filesText = repoContext.keyFiles
        .map((f) => `--- FILE: ${f.path} ---\n${f.content}`)
        .join("\n\n");

      repoSnippet = `Repo: ${repoContext.owner}/${repoContext.repo}
Files: ${repoContext.files.join(", ")}
README:
${repoContext.readme}

Key Files:
${filesText}`;
    }

    const result = await verifyProof({
      profile: body.profile as StudentProfile,
      sprint: body.sprint as WeeklySprint,
      milestoneType: body.milestoneType,
      proofType: body.proofType,
      proofInput: body.proofInput,
      repoSnippet,
    });

    return NextResponse.json(
      {
        ...result,
        precheckStatus: body.proofType === "github" ? "READY" : undefined,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not verify submission right now. Please try again." },
      { status: 500 }
    );
  }
}
