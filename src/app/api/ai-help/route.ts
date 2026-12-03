import { NextResponse } from "next/server";
import { GoogleGenAI, Type, type Schema } from "@google/genai";

const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

export interface StudentAiContext {
  name: string;
  stream: string;
  level: number;
  goal: string;
  hoursPerWeek: number;
  weekNumber: number;
  focusTheme: string;
  learnTask: string;
  projectTitle: string;
  projectDeliverable: string;
  todayTasks: Array<{ text: string; done: boolean; section: string }>;
  progress: {
    overallPct: number;
    learningPct: number;
    projectsPct: number;
    internshipsPct: number;
    hackathonsPct: number;
  };
  currentStreak: number;
  matchedOpportunity: { title: string; platform: string; deadline: string };
  savedOpportunitiesCount: number;
}

const PRESET_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    shortAnswer: { type: Type.STRING },
    steps: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    whatToDoNext: { type: Type.STRING },
  },
  required: ["shortAnswer", "steps", "whatToDoNext"],
};

function formatContextBlock(ctx: StudentAiContext): string {
  const todayList =
    ctx.todayTasks.length > 0
      ? ctx.todayTasks
          .map((t) => `- [${t.done ? "done" : "todo"}] (${t.section}) ${t.text}`)
          .join("\n")
      : "- No tasks scheduled specifically for today.";

  return `STUDENT CONTEXT (always ground your advice in this exact data):
- Name: ${ctx.name}
- Stream: ${ctx.stream} | Level: ${ctx.level} | Hours/week: ${ctx.hoursPerWeek}
- Goal: ${ctx.goal}
- Active Week: Week ${ctx.weekNumber} (${ctx.focusTheme})
- Learn Task: ${ctx.learnTask}
- Project: ${ctx.projectTitle} — ${ctx.projectDeliverable}
- Today's Tasks:
${todayList}
- Progress: Overall ${ctx.progress.overallPct}% (Learning ${ctx.progress.learningPct}%, Projects ${ctx.progress.projectsPct}%, Internships ${ctx.progress.internshipsPct}%, Hackathons ${ctx.progress.hackathonsPct}%)
- Current Streak: ${ctx.currentStreak} days
- Matched Opportunity: ${ctx.matchedOpportunity.title} (${ctx.matchedOpportunity.platform}, ${ctx.matchedOpportunity.deadline})
- Saved Opportunities: ${ctx.savedOpportunitiesCount}`;
}

const SYSTEM_INSTRUCTION = `You are Ask Skillo, a focused study and career-prep companion for engineering students.
RULES:
1. Answer ONLY questions about studying, roadmaps, coding/engineering projects, hackathons, internships, career prep, or how to use Skillo.
2. If the user asks anything off-topic (e.g., cooking recipes, travel, general trivia, entertainment, politics), politely redirect in ONE concise sentence back to their study plan, project, or career prep.
3. Always reference concrete items from the provided STUDENT CONTEXT when relevant (specific task names, project title, level, or opportunity).
4. Keep answers clear, concise, practical, and free of fluff, emojis, or generic hype.`;

function buildFallbackPreset(
  prompt: string,
  ctx: StudentAiContext
): { shortAnswer: string; steps: string[]; whatToDoNext: string } {
  const pendingToday = ctx.todayTasks.filter((t) => !t.done);
  const lower = prompt.toLowerCase();

  if (lower.includes("today")) {
    return {
      shortAnswer:
        pendingToday.length > 0
          ? `Focus on finishing your ${pendingToday.length} remaining task${pendingToday.length === 1 ? "" : "s"} for today: "${pendingToday[0].text}".`
          : `You have finished all of today's scheduled tasks for Week ${ctx.weekNumber}. Use extra time on "${ctx.projectTitle}".`,
      steps:
        pendingToday.length > 0
          ? pendingToday.map((t, i) => `${i + 1}. Complete: ${t.text}`)
          : [
              `1. Review your notes on ${ctx.learnTask}.`,
              `2. Push one small improvement to ${ctx.projectTitle}.`,
            ],
      whatToDoNext:
        pendingToday.length > 0
          ? `Open Today's tasks on This week and check off "${pendingToday[0].text}".`
          : `Open This week's tasks to preview tomorrow's step or run a 5-minute practice quiz.`,
    };
  }

  if (lower.includes("roadmap") || lower.includes("week")) {
    return {
      shortAnswer: `Week ${ctx.weekNumber} connects "${ctx.learnTask}" directly to shipping "${ctx.projectTitle}" (${ctx.hoursPerWeek} hrs/week budget).`,
      steps: [
        `1. Learn: ${ctx.learnTask} so the core concept clicks first.`,
        `2. Build: ${ctx.projectTitle} — ${ctx.projectDeliverable}`,
        `3. Apply: Connect your work to ${ctx.matchedOpportunity.title} (${ctx.matchedOpportunity.platform}).`,
      ],
      whatToDoNext: `Open "This week's tasks" in the deck to tick through the remaining steps in order.`,
    };
  }

  if (lower.includes("track") || lower.includes("level")) {
    return {
      shortAnswer: `You are at ${ctx.progress.overallPct}% overall for Level ${ctx.level}, with ${ctx.progress.learningPct}% learning and ${ctx.progress.projectsPct}% projects verified.`,
      steps: [
        `1. Keep your ${ctx.currentStreak}-day streak moving by finishing today's checklist items.`,
        `2. Verify "${ctx.projectTitle}" via Show your work to raise your Projects score.`,
        `3. Mark saved opportunities as Prepared or Applied to lift your Opportunities score.`,
      ],
      whatToDoNext: `Check My Progress to see which pillar has the quickest win for Level ${ctx.level}.`,
    };
  }

  return {
    shortAnswer: `For internship prep in ${ctx.stream} (Level ${ctx.level}), anchor on one concrete repo ("${ctx.projectTitle}") and clean README proof.`,
    steps: [
      `1. Ship a working version of "${ctx.projectTitle}" with sample inputs and clear run steps.`,
      `2. Open Opportunities -> Internships and pick one role matching ${ctx.stream}.`,
      `3. Use "Switch current learning to internship prep" or "Add extra prep hours" to align this week.`,
    ],
    whatToDoNext: `Head to Opportunities -> Internships and pin one target role for this week.`,
  };
}

function buildFallbackChatText(prompt: string, ctx: StudentAiContext): string {
  const lower = prompt.toLowerCase();
  const isCareerOrStudy =
    /\b(learn|study|code|python|react|next|js|ts|sql|ai|ml|data|cyber|security|project|github|repo|intern|internship|hackathon|roadmap|week|task|streak|progress|skillo|resume|interview|dsa|algorithm|debug|error|api|build|ship)\b/i.test(
      lower
    );

  if (!isCareerOrStudy) {
    return `I can only help with your study roadmap, coding projects, internships, hackathons, and Skillo plan—ask me anything about Week ${ctx.weekNumber} or your ${ctx.stream} goals.`;
  }

  const pendingToday = ctx.todayTasks.filter((t) => !t.done);
  if (pendingToday.length > 0) {
    return `Based on your Week ${ctx.weekNumber} plan (${ctx.focusTheme}), start with today's next task: "${pendingToday[0].text}". Once today's ${pendingToday.length} remaining item(s) are done, move toward "${ctx.projectTitle}" and verify your repo in Show your work.`;
  }

  return `You are all caught up on today's tasks for Week ${ctx.weekNumber} (${ctx.progress.overallPct}% overall for Level ${ctx.level}). Your best next move is advancing "${ctx.projectTitle}" or preparing for ${ctx.matchedOpportunity.title} on ${ctx.matchedOpportunity.platform}.`;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      mode?: "preset" | "chat";
      prompt?: string;
      messages?: Array<{ role: "user" | "assistant"; content: string }>;
      context?: StudentAiContext;
      imageBase64?: string;
      imageMimeType?: string;
    };

    const ctx: StudentAiContext = body.context ?? {
      name: "Student",
      stream: "AI & Data",
      level: 1,
      goal: "Build a real project",
      hoursPerWeek: 8,
      weekNumber: 1,
      focusTheme: "Weekly Sprint",
      learnTask: "Core fundamentals",
      projectTitle: "Starter Project",
      projectDeliverable: "A small working GitHub repo",
      todayTasks: [],
      progress: {
        overallPct: 0,
        learningPct: 0,
        projectsPct: 0,
        internshipsPct: 0,
        hackathonsPct: 0,
      },
      currentStreak: 0,
      matchedOpportunity: {
        title: "Beginner Hackathon",
        platform: "Unstop",
        deadline: "In 7 days",
      },
      savedOpportunitiesCount: 0,
    };

    const contextBlock = formatContextBlock(ctx);
    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (body.mode === "preset") {
      const prompt = (body.prompt ?? "What should I focus on today?").trim();
      if (!apiKey) {
        return NextResponse.json({
          answer: buildFallbackPreset(prompt, ctx),
          mode: "fallback",
        });
      }

      try {
        const ai = new GoogleGenAI({ apiKey });
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 10_000);
        const res = await ai.models.generateContent({
          model: MODEL,
          contents: `${SYSTEM_INSTRUCTION}\n\n${contextBlock}\n\nSTUDENT QUESTION: ${prompt}\n\nRespond with a concise shortAnswer, 2-4 concrete steps, and one clear whatToDoNext sentence.`,
          config: {
            responseMimeType: "application/json",
            responseSchema: PRESET_SCHEMA,
            temperature: 0.3,
            abortSignal: controller.signal,
          },
        });
        clearTimeout(timer);
        const parsed = res.text ? JSON.parse(res.text) : null;
        if (parsed?.shortAnswer && Array.isArray(parsed?.steps)) {
          return NextResponse.json({ answer: parsed, mode: "live" });
        }
      } catch {
        // Fall through to deterministic fallback
      }

      return NextResponse.json({
        answer: buildFallbackPreset(prompt, ctx),
        mode: "fallback",
      });
    }

    // Streaming chat mode
    const history = Array.isArray(body.messages) ? body.messages.slice(-10) : [];
    const latestUserMessage =
      [...history].reverse().find((m) => m.role === "user")?.content?.trim() ||
      body.prompt?.trim() ||
      "";
    const hasImage = Boolean(body.imageBase64 && body.imageBase64.trim());

    if (!latestUserMessage && !hasImage) {
      return new Response("Please type a question first.", { status: 400 });
    }

    if (!apiKey) {
      if (hasImage) {
        return new Response(
          "Image analysis is not available in offline mode right now. Paste the error message or code text here and Ask Skillo will help right away.",
          { headers: { "Content-Type": "text/plain; charset=utf-8" } }
        );
      }
      const fallback = buildFallbackChatText(latestUserMessage, ctx);
      return new Response(fallback, {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }

    const ai = new GoogleGenAI({ apiKey });
    const conversationLines = history
      .map((m) => `${m.role === "user" ? "Student" : "Ask Skillo"}: ${m.content}`)
      .join("\n");

    const textPrompt = `${SYSTEM_INSTRUCTION}\n\n${contextBlock}\n\nCONVERSATION:\n${conversationLines}${
      hasImage
        ? "\n\nThe student attached an image (screenshot/code/notes). Explain or answer clearly based on the image and their Skillo plan."
        : ""
    }\n\nAsk Skillo:`;

    const contents = hasImage
      ? [
          {
            inlineData: {
              data: body.imageBase64!,
              mimeType: body.imageMimeType || "image/png",
            },
          },
          textPrompt,
        ]
      : textPrompt;

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const responseStream = await ai.models.generateContentStream({
            model: MODEL,
            contents,
            config: { temperature: 0.35 },
          });

          let emitted = false;
          for await (const chunk of responseStream) {
            const text = chunk.text;
            if (text) {
              emitted = true;
              controller.enqueue(encoder.encode(text));
            }
          }
          if (!emitted) {
            controller.enqueue(
              encoder.encode(
                hasImage
                  ? "I couldn't read that image cleanly. Could you paste the text or code snippet here instead?"
                  : buildFallbackChatText(latestUserMessage, ctx)
              )
            );
          }
        } catch {
          controller.enqueue(
            encoder.encode(
              hasImage
                ? "Image reading isn't available with the current connection. Please paste the text or error message here instead."
                : buildFallbackChatText(latestUserMessage, ctx)
            )
          );
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
      },
    });
  } catch {
    return new Response("Could not process your request right now.", {
      status: 400,
    });
  }
}
