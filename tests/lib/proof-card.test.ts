import { describe, it, expect } from "vitest";
import { buildProofCardSvg } from "@/lib/proof-card";

describe("buildProofCardSvg", () => {
  it("escapes XML special characters safely and includes title, date, repo URL, and deltas", () => {
    const svg = buildProofCardSvg({
      studentName: 'Aarav <Sharma> & "Friends"',
      streamLabel: "AI & Data",
      levelLabel: "Level 1 · Basics",
      weekNumber: 2,
      itemTitle: 'Built <Attendance> CLI & "Alert" Script',
      feedback: "Clean repo with clear README & tests > 80% coverage.",
      radarDelta: {
        projects: 14,
        shipping: 8,
        logic: 0,
      },
      repoUrl: "https://github.com/aarav/attendance?tab=readme&v=1",
      verifiedDate: "Dec 2, 2026",
    });

    expect(svg).toContain('width="800" height="460"');
    expect(svg).toContain("#FFFFFF");
    expect(svg).toContain("#1A1A1A");
    expect(svg).toContain("#C2410C");
    expect(svg).toContain("#166534");
    expect(svg).toContain("Verified · Week 2");
    expect(svg).toContain("Dec 2, 2026");
    expect(svg).toContain("+14 Projects");
    expect(svg).toContain("+8 Shipping");
    expect(svg).not.toContain("+0 Logic");

    // Verify XML escaping (no raw unescaped <script> or & in text nodes)
    expect(svg).toContain("Aarav &lt;Sharma&gt; &amp; &quot;Friends&quot;");
    expect(svg).toContain(
      "Built &lt;Attendance&gt; CLI &amp; &quot;Alert&quot; Script"
    );
    expect(svg).toContain(
      "Clean repo with clear README &amp; tests &gt; 80% coverage."
    );
    expect(svg).toContain(
      "https://github.com/aarav/attendance?tab=readme&amp;v=1"
    );
  });

  it("omits repo URL fallback cleanly when repoUrl is not provided", () => {
    const svg = buildProofCardSvg({
      studentName: "Diya",
      streamLabel: "Web & App Dev",
      levelLabel: "Level 2 · Intermediate",
      weekNumber: 1,
      itemTitle: "REST API Rate Limiter",
      feedback: "Explained token bucket logic clearly.",
      radarDelta: { logic: 10 },
      verifiedDate: "Dec 1, 2026",
    });

    expect(svg).toContain("REST API Rate Limiter");
    expect(svg).toContain("+10 Logic");
    expect(svg).toContain("Verified proof of work · skillo.app");
  });
});
