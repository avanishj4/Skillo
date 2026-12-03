import { NextResponse } from "next/server";
import { GoogleGenAI, Type, type Schema } from "@google/genai";
import type { MatchedOpportunity, OpportunityType } from "@/lib/types";

const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

const EXTRACT_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    type: { type: Type.STRING, enum: ["hackathon", "internship"] },
    title: { type: Type.STRING },
    platform: { type: Type.STRING },
    deadline: { type: Type.STRING },
    fitReason: { type: Type.STRING },
    url: { type: Type.STRING },
    requiredSkills: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    whatToPrepare: { type: Type.STRING },
    whoFor: { type: Type.STRING },
  },
  required: ["type", "title", "platform", "deadline", "fitReason", "url"],
};

function fallbackExtract(
  rawText: string,
  kindHint?: OpportunityType
): MatchedOpportunity {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const urlMatch = rawText.match(/https?:\/\/[^\s)]+/i);
  const inferredType: OpportunityType =
    kindHint ??
    (/\b(intern|internship|stipend|role|hiring|apply)\b/i.test(rawText)
      ? "internship"
      : "hackathon");

  const deadlineMatch = rawText.match(
    /(?:deadline|due|closes?|last date)[:\s-]+([^\n.,;]+)/i
  );

  return {
    id: `custom-${inferredType}-${Date.now()}`,
    type: inferredType,
    title:
      lines[0]?.slice(0, 72) ||
      (inferredType === "internship"
        ? "Custom Internship"
        : "Custom Hackathon"),
    platform: lines[1]?.slice(0, 40) || "Added by you",
    deadline: deadlineMatch?.[1]?.trim().slice(0, 28) || "In 14 days",
    readinessPct: 75,
    fitReason:
      lines.slice(1, 3).join(" ").slice(0, 160) ||
      "Added from your saved opportunity details.",
    url: urlMatch?.[0] || "https://unstop.com/",
    source: "custom",
    tags: [inferredType === "internship" ? "Internship" : "Hackathon", "Custom"],
    requiredSkills: ["Core problem solving", "GitHub portfolio", "Clean README"],
    whatToPrepare:
      "Prepare a focused 1-project summary and double check the submission link.",
    whoFor: "Students building practical proof of work",
  };
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      text?: string;
      imageBase64?: string;
      mimeType?: string;
      kindHint?: OpportunityType;
    };

    const text = typeof body.text === "string" ? body.text.trim() : "";
    const imageBase64 =
      typeof body.imageBase64 === "string" ? body.imageBase64.trim() : "";
    const mimeType =
      typeof body.mimeType === "string" && body.mimeType.startsWith("image/")
        ? body.mimeType
        : "image/png";

    if (!text && !imageBase64) {
      return NextResponse.json(
        { error: "Paste text or upload a screenshot first." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json({
        opportunity: fallbackExtract(text || "Uploaded opportunity screenshot", body.kindHint),
        mode: "fallback",
      });
    }

    const ai = new GoogleGenAI({ apiKey });
    const parts: Array<
      { text: string } | { inlineData: { mimeType: string; data: string } }
    > = [
      {
        text: `Extract structured details for a student opportunity (either "hackathon" or "internship").
Hint from user tab: ${body.kindHint ?? "auto-detect"}.
Return concise plain-language strings. For "platform", return the company/organisation or hackathon host name. For "deadline", return a short readable phrase like "In 7 days" or "Dec 18". For "url", return the extracted URL or a valid https fallback URL if none was given.
${text ? `Pasted details:\n${text.slice(0, 4000)}` : "Extract from the attached screenshot."}`,
      },
    ];

    if (imageBase64) {
      parts.push({
        inlineData: {
          mimeType,
          data: imageBase64,
        },
      });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);

    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: [{ role: "user", parts }],
        config: {
          responseMimeType: "application/json",
          responseSchema: EXTRACT_SCHEMA,
          temperature: 0.2,
          abortSignal: controller.signal,
        },
      });
      clearTimeout(timer);

      const parsed = response.text ? JSON.parse(response.text) : null;
      if (!parsed || !parsed.title) {
        return NextResponse.json({
          opportunity: fallbackExtract(text, body.kindHint),
          mode: "fallback",
        });
      }

      const oppType: OpportunityType =
        parsed.type === "internship" ? "internship" : "hackathon";
      const safeUrl =
        typeof parsed.url === "string" && /^https?:\/\//i.test(parsed.url)
          ? parsed.url
          : "https://unstop.com/";

      const opportunity: MatchedOpportunity = {
        id: `custom-${oppType}-${Date.now()}`,
        type: oppType,
        title: String(parsed.title).slice(0, 90),
        platform: String(parsed.platform || "Organisation").slice(0, 50),
        deadline: String(parsed.deadline || "In 14 days").slice(0, 32),
        readinessPct: 76,
        fitReason: String(parsed.fitReason || "Extracted from your submission.").slice(0, 220),
        url: safeUrl,
        source: "custom",
        tags: [oppType === "internship" ? "Internship" : "Hackathon", "Custom"],
        requiredSkills: Array.isArray(parsed.requiredSkills)
          ? parsed.requiredSkills.map(String).slice(0, 5)
          : undefined,
        whatToPrepare: parsed.whatToPrepare ? String(parsed.whatToPrepare) : undefined,
        whoFor: parsed.whoFor ? String(parsed.whoFor) : undefined,
      };

      return NextResponse.json({ opportunity, mode: "live" });
    } catch {
      clearTimeout(timer);
      return NextResponse.json({
        opportunity: fallbackExtract(text || "Screenshot opportunity", body.kindHint),
        mode: "fallback",
      });
    }
  } catch {
    return NextResponse.json(
      { error: "Could not read that opportunity. Try again." },
      { status: 400 }
    );
  }
}
