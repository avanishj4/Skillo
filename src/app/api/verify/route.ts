import { NextRequest, NextResponse } from "next/server";
import { verifyProof } from "@/lib/gemini";
import { inspectRepoForVerification } from "@/lib/github";
import type { VerifyRequest } from "@/lib/types";

export async function POST(req: NextRequest) {
  let body: Partial<VerifyRequest>;
  try {
    body = (await req.json()) as Partial<VerifyRequest>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (
    !body.profile ||
    !body.sprint ||
    (body.milestoneType !== "skill" && body.milestoneType !== "project") ||
    (body.proofType !== "github" && body.proofType !== "text") ||
    typeof body.proofInput !== "string" ||
    !body.proofInput.trim()
  ) {
    return NextResponse.json(
      {
        error:
          "profile, sprint, milestoneType ('skill'|'project'), proofType ('github'|'text'), and non-empty proofInput are required",
      },
      { status: 400 }
    );
  }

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
    profile: body.profile,
    sprint: body.sprint,
    milestoneType: body.milestoneType,
    proofType: body.proofType,
    proofInput: body.proofInput.trim(),
    repoSnippet,
  });

  return NextResponse.json(
    {
      ...result,
      precheckStatus: body.proofType === "github" ? "READY" : undefined,
    },
    { status: 200 }
  );
}
