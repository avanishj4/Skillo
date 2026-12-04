import { NextRequest, NextResponse } from "next/server";
import { apiError, enforceRateLimit, parseJsonBody } from "@/lib/api-utils";
import { verifyProof } from "@/lib/gemini";
import { inspectRepoForVerification } from "@/lib/github";
import { VerifyRequestSchema } from "@/lib/schemas";
import type { StudentProfile, WeeklySprint } from "@/lib/types";

export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, "verify", 20, 60_000);
  if (limited) return limited;

  const parsed = await parseJsonBody(
    req,
    VerifyRequestSchema,
    "profile, sprint, milestoneType ('skill'|'project'), proofType ('github'|'text'), and non-empty proofInput are required"
  );
  if (!parsed.ok) return parsed.response;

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
    return apiError("Could not verify submission right now. Please try again.", 500);
  }
}
