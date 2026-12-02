import { describe, it, expect, beforeEach } from "vitest";
import {
  parseGitHubRepoUrl,
  inspectRepoForVerification,
  clearRepoCache,
} from "@/lib/github";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("GitHub 5-step deterministic pre-check & cache", () => {
  beforeEach(() => {
    clearRepoCache();
  });

  it("step 1: rejects invalid GitHub repo URLs", async () => {
    expect(parseGitHubRepoUrl("not-a-url")).toBeNull();
    expect(parseGitHubRepoUrl("https://gitlab.com/user/repo")).toBeNull();

    const res = await inspectRepoForVerification("https://example.com/foo");
    expect(res.status).toBe("INVALID_URL");
  });

  it("step 2: returns helpful private/404 message when GitHub returns 404", async () => {
    const mockFetch: typeof fetch = async () => jsonResponse({ message: "Not Found" }, 404);
    const res = await inspectRepoForVerification(
      "https://github.com/aarav/private-repo",
      mockFetch
    );
    expect(res.status).toBe("NOT_FOUND");
    if (res.status === "NOT_FOUND") {
      expect(res.message).toContain("Repository not found or private");
      expect(res.message).toContain("Code/Explanation");
    }
  });

  it("step 3: handles 403/429 rate limit without penalizing student", async () => {
    const mockFetch: typeof fetch = async () =>
      jsonResponse({ message: "API rate limit exceeded" }, 403);
    const res = await inspectRepoForVerification(
      "https://github.com/aarav/rate-limited",
      mockFetch
    );
    expect(res.status).toBe("RATE_LIMITED");
    if (res.status === "RATE_LIMITED") {
      expect(res.message).toContain("Code/Explanation");
    }
  });

  it("step 4a: returns deterministic NEEDS_WORK for empty repo", async () => {
    const mockFetch: typeof fetch = async () =>
      jsonResponse({
        name: "empty-repo",
        size: 0,
        fork: false,
        default_branch: "main",
      });
    const res = await inspectRepoForVerification(
      "https://github.com/aarav/empty-repo",
      mockFetch
    );
    expect(res.status).toBe("NEEDS_WORK");
    if (res.status === "NEEDS_WORK") {
      expect(res.feedback).toContain("empty");
    }
  });

  it("step 4b: returns deterministic NEEDS_WORK for fork with no own commits", async () => {
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.endsWith("/repos/aarav/forked-repo")) {
        return jsonResponse({
          name: "forked-repo",
          size: 120,
          fork: true,
          default_branch: "main",
          owner: { login: "aarav" },
        });
      }
      if (url.includes("/commits")) {
        return jsonResponse([
          { author: { login: "original-author" }, commit: { message: "init" } },
        ]);
      }
      return jsonResponse({}, 404);
    };

    const res = await inspectRepoForVerification(
      "https://github.com/aarav/forked-repo",
      mockFetch
    );
    expect(res.status).toBe("NEEDS_WORK");
    if (res.status === "NEEDS_WORK") {
      expect(res.feedback.toLowerCase()).toContain("fork");
    }
  });

  it("step 5: fetches tree, README, up to 3 truncated files, and caches by URL", async () => {
    let fetchCount = 0;
    const mockFetch: typeof fetch = async (input) => {
      fetchCount += 1;
      const url = String(input);
      if (url.endsWith("/repos/aarav/notes-rag")) {
        return jsonResponse({
          name: "notes-rag",
          size: 45,
          fork: false,
          default_branch: "main",
          owner: { login: "aarav" },
        });
      }
      if (url.includes("/git/trees/")) {
        return jsonResponse({
          tree: [
            { path: "README.md", type: "blob", size: 200 },
            { path: "main.py", type: "blob", size: 400 },
            { path: "utils.py", type: "blob", size: 300 },
            { path: "app.py", type: "blob", size: 350 },
            { path: "extra.py", type: "blob", size: 250 },
          ],
        });
      }
      if (url.includes("/contents/README.md")) {
        return jsonResponse({
          content: Buffer.from(
            "# Notes RAG\nA Python tool that chunks lecture notes and checks 75% attendance."
          ).toString("base64"),
        });
      }
      if (url.includes("/contents/")) {
        return jsonResponse({
          content: Buffer.from("def analyze_notes(text):\n    return len(text)\n").toString(
            "base64"
          ),
        });
      }
      return jsonResponse({}, 404);
    };

    const first = await inspectRepoForVerification(
      "https://github.com/aarav/notes-rag",
      mockFetch
    );
    expect(first.status).toBe("READY");
    if (first.status === "READY") {
      expect(first.repoContext.keyFiles.length).toBeLessThanOrEqual(3);
      expect(first.repoContext.readme).toContain("Notes RAG");
    }

    const countAfterFirst = fetchCount;
    const second = await inspectRepoForVerification(
      "https://github.com/aarav/notes-rag",
      mockFetch
    );
    expect(second.status).toBe("READY");
    expect(fetchCount).toBe(countAfterFirst);
  });
});
