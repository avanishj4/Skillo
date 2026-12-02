import type { GitHubSummary } from "@/lib/types";

export interface RepoContext {
  owner: string;
  repo: string;
  files: string[];
  readme: string;
  keyFiles: Array<{ path: string; content: string }>;
}

export type RepoInspectionResult =
  | { status: "INVALID_URL"; message: string }
  | { status: "NOT_FOUND"; message: string }
  | { status: "RATE_LIMITED"; message: string }
  | { status: "NEEDS_WORK"; feedback: string }
  | { status: "READY"; repoContext: RepoContext };

const repoCache = new Map<string, RepoInspectionResult>();

export function clearRepoCache(): void {
  repoCache.clear();
}

function buildHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "CompassOS-Career-Companion",
  };
  const token = process.env.GITHUB_TOKEN;
  if (token && token.trim()) {
    headers.Authorization = `Bearer ${token.trim()}`;
  }
  return headers;
}

export function parseGitHubRepoUrl(
  rawUrl: string
): { owner: string; repo: string } | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (
      parsed.hostname !== "github.com" &&
      parsed.hostname !== "www.github.com"
    ) {
      return null;
    }
    const parts = parsed.pathname
      .replace(/^\/+|\/+$/g, "")
      .split("/")
      .filter(Boolean);
    if (parts.length < 2) return null;
    const owner = parts[0];
    const repo = parts[1].replace(/\.git$/i, "");
    if (!owner || !repo) return null;
    return { owner, repo };
  } catch {
    return null;
  }
}

export async function fetchGitHubProfileSummary(
  username: string,
  fetchImpl: typeof fetch = fetch
): Promise<GitHubSummary | null> {
  const clean = username.trim().replace(/^@/, "");
  if (!clean) return null;

  try {
    const res = await fetchImpl(
      `https://api.github.com/users/${encodeURIComponent(clean)}/repos?sort=updated&per_page=10`,
      { headers: buildHeaders(), signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) {
      return {
        username: clean,
        publicRepos: 0,
        topLanguages: [],
        hasReadme: false,
        tierLabel: "Day-0 Foundation Tier",
      };
    }
    const repos = (await res.json()) as Array<{
      fork?: boolean;
      language?: string | null;
      size?: number;
      description?: string | null;
    }>;
    const ownRepos = repos.filter((r) => !r.fork && (r.size ?? 0) > 0);
    const langs = Array.from(
      new Set(
        ownRepos
          .map((r) => r.language)
          .filter((l): l is string => Boolean(l))
      )
    ).slice(0, 4);

    return {
      username: clean,
      publicRepos: ownRepos.length,
      topLanguages: langs,
      hasReadme: ownRepos.some((r) => Boolean(r.description)),
      tierLabel:
        ownRepos.length === 0
          ? "Day-0 Foundation Tier"
          : ownRepos.length >= 3
            ? "Early Shipper"
            : "Active Builder",
    };
  } catch {
    return {
      username: clean,
      publicRepos: 0,
      topLanguages: [],
      hasReadme: false,
      tierLabel: "Day-0 Foundation Tier",
    };
  }
}

function isDefaultOnlyReadme(readme: string): boolean {
  const trimmed = readme.trim();
  if (!trimmed) return true;
  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  return lines.length <= 1 && trimmed.length < 40;
}

function pickKeyFilePaths(files: string[]): string[] {
  const codeExts = /\.(py|ts|tsx|js|jsx|ipynb|sql|go|rs|java|cpp|c)$/i;
  return files
    .filter(
      (f) =>
        codeExts.test(f) &&
        !f.includes("node_modules/") &&
        !f.startsWith(".") &&
        !f.endsWith(".min.js")
    )
    .slice(0, 3);
}

async function fetchFileText(
  owner: string,
  repo: string,
  filePath: string,
  fetchImpl: typeof fetch
): Promise<string> {
  const res = await fetchImpl(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${filePath}`,
    { headers: buildHeaders(), signal: AbortSignal.timeout(5000) }
  );
  if (!res.ok) return "";
  const data = (await res.json()) as { content?: string; encoding?: string };
  if (!data.content) return "";
  try {
    const decoded = Buffer.from(data.content, "base64").toString("utf-8");
    return decoded.slice(0, 1800);
  } catch {
    return "";
  }
}

export async function inspectRepoForVerification(
  repoUrl: string,
  fetchImpl: typeof fetch = fetch
): Promise<RepoInspectionResult> {
  // Step 1: Validate URL format
  const parsed = parseGitHubRepoUrl(repoUrl);
  if (!parsed) {
    return {
      status: "INVALID_URL",
      message:
        "Please enter a valid public GitHub repository URL (e.g. https://github.com/username/repo).",
    };
  }

  const cacheKey = `${parsed.owner.toLowerCase()}/${parsed.repo.toLowerCase()}`;
  const cached = repoCache.get(cacheKey);
  if (cached) return cached;

  const repoApiUrl = `https://api.github.com/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}`;
  let repoRes: Response;
  try {
    repoRes = await fetchImpl(repoApiUrl, {
      headers: buildHeaders(),
      signal: AbortSignal.timeout(6000),
    });
  } catch {
    return {
      status: "RATE_LIMITED",
      message:
        "Could not reach GitHub right now. Switch to the Code/Explanation toggle to verify your work without waiting.",
    };
  }

  // Step 2: 404 (not found or private)
  if (repoRes.status === 404) {
    return {
      status: "NOT_FOUND",
      message:
        "Repository not found or private. Repos must be public, or switch to Code/Explanation.",
    };
  }

  // Step 3: 403 / 429 rate limit
  if (repoRes.status === 403 || repoRes.status === 429) {
    return {
      status: "RATE_LIMITED",
      message:
        "GitHub API rate limit reached. You are not penalized — switch to Code/Explanation to verify immediately.",
    };
  }

  if (!repoRes.ok) {
    return {
      status: "NOT_FOUND",
      message:
        "Unable to read repository metadata. Ensure the repo is public, or switch to Code/Explanation.",
    };
  }

  const repoMeta = (await repoRes.json()) as {
    size?: number;
    fork?: boolean;
    default_branch?: string;
    owner?: { login?: string };
  };

  // Step 4a: Empty repo
  if (!repoMeta.size || repoMeta.size === 0) {
    return {
      status: "NEEDS_WORK",
      feedback:
        "This repository appears to be empty. Push at least one source file and a short README before verifying.",
    };
  }

  // Step 4b: Fork with no own commits
  if (repoMeta.fork) {
    const commitsRes = await fetchImpl(
      `${repoApiUrl}/commits?per_page=10`,
      { headers: buildHeaders(), signal: AbortSignal.timeout(5000) }
    );
    if (commitsRes.ok) {
      const commits = (await commitsRes.json()) as Array<{
        author?: { login?: string } | null;
      }>;
      const ownerLogin = (repoMeta.owner?.login || parsed.owner).toLowerCase();
      const hasOwnCommit = commits.some(
        (c) => c.author?.login?.toLowerCase() === ownerLogin
      );
      if (!hasOwnCommit) {
        return {
          status: "NEEDS_WORK",
          feedback:
            "This repository is a fork with no commits authored by you yet. Push your own implementation commits and try again.",
        };
      }
    }
  }

  const branch = repoMeta.default_branch || "main";
  const treeRes = await fetchImpl(
    `${repoApiUrl}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
    { headers: buildHeaders(), signal: AbortSignal.timeout(6000) }
  );

  if (treeRes.status === 403 || treeRes.status === 429) {
    return {
      status: "RATE_LIMITED",
      message:
        "GitHub API rate limit reached while reading repo files. Switch to Code/Explanation to verify immediately.",
    };
  }

  const treeData = treeRes.ok
    ? ((await treeRes.json()) as {
        tree?: Array<{ path?: string; type?: string }>;
      })
    : { tree: [] };

  const files = (treeData.tree ?? [])
    .filter((item) => item.type === "blob" && item.path)
    .map((item) => item.path as string);

  if (files.length === 0) {
    return {
      status: "NEEDS_WORK",
      feedback:
        "No files found on the default branch. Push your code and README, then verify again.",
    };
  }

  const readmePath = files.find((f) => /^readme(\.md|\.txt)?$/i.test(f));
  const readme = readmePath
    ? await fetchFileText(parsed.owner, parsed.repo, readmePath, fetchImpl)
    : "";

  const keyPaths = pickKeyFilePaths(files);
  if (keyPaths.length === 0 && isDefaultOnlyReadme(readme)) {
    return {
      status: "NEEDS_WORK",
      feedback:
        "Only a default or minimal README was found with no code files. Add your implementation files and explain what you built in README.md.",
    };
  }

  // Step 5: Valid non-trivial public repo -> fetch up to 3 truncated key files & cache
  const keyFiles: Array<{ path: string; content: string }> = [];
  for (const kp of keyPaths) {
    const content = await fetchFileText(
      parsed.owner,
      parsed.repo,
      kp,
      fetchImpl
    );
    if (content) {
      keyFiles.push({ path: kp, content });
    }
  }

  const result: RepoInspectionResult = {
    status: "READY",
    repoContext: {
      owner: parsed.owner,
      repo: parsed.repo,
      files: files.slice(0, 40),
      readme,
      keyFiles,
    },
  };

  repoCache.set(cacheKey, result);
  return result;
}
