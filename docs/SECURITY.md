# Skillo — Security Model & Honest Limits

## 1. Architecture & Threat Model

Skillo is a client-first Next.js 15 App Router web application with stateless server API routes. It has **no user accounts, no login system, and no server database** — student profiles, roadmaps, quiz history, and portfolio items are persisted locally in the student's browser (`localStorage` and `IndexedDB`).

Primary threats considered:
1. **API key exposure:** Exposing `GEMINI_API_KEY` or `GITHUB_TOKEN` in client bundles or git history.
2. **Untrusted API payloads & abuse:** Oversized JSON bodies, invalid types, missing timeouts, or rapid automated calls to AI-backed endpoints.
3. **Prompt injection:** Malicious instructions inside student-pasted opportunity text, uploaded screenshots, Ask Skillo chat messages, or inspected GitHub repository README/code files.
4. **Cross-Site Scripting (XSS) & unsafe links:** Unsanitised HTML injection or `javascript:` / `data:` URLs in rendered resource, repo, or opportunity links.
5. **Corrupted or legacy browser storage:** Malformed JSON or older stored schemas crashing client hydration.
6. **Abusive file uploads:** Unsupported file types or oversized binaries exhausting browser storage or API memory.

---

## 2. What Is Protected

- **Server-only secrets:** `GEMINI_API_KEY`, `GEMINI_MODEL`, and `GITHUB_TOKEN` are read exclusively on the server (`src/lib/gemini.ts`, `src/lib/github.ts`, `src/app/api/*`). Only `NEXT_PUBLIC_SITE_URL` (canonical public site URL) uses `NEXT_PUBLIC_`. `.env*` files are gitignored, `.env.example` lists names only, and git history contains no committed `.env` or key files.
- **Schema-validated API boundaries:** All 7 API routes (`/api/diagnose`, `/api/replan`, `/api/verify`, `/api/hackathons`, `/api/roadmap/week`, `/api/ai-help`, `/api/opportunities/extract`) parse request bodies with Zod schemas (`src/lib/schemas.ts`) enforcing type checks, max string lengths, and max array/image payload sizes.
- **Timeouts & rate limiting:** Every POST API route enforces a per-IP sliding-window rate limit (`src/lib/rate-limit.ts`) returning `429` with `Retry-After`. Outbound Gemini calls use `AbortController` timeouts (`10s` structured JSON, `15s` streaming) and fall back deterministically on failure without leaking stack traces or upstream error details. GitHub fetches use `5–6s` `AbortSignal.timeout`.
- **Prompt-injection isolation & output validation:** User inputs (`name`, `goal`, `focusTopic`, `constraint`, chat messages, opportunity text, and GitHub repo snippets) are wrapped in `<untrusted_user_input>` or `<untrusted_repo_data>` delimiters with explicit instructions to treat them as data only. Structured Gemini outputs are validated against Zod schemas (`src/lib/schemas.ts`), and Ask Skillo responses are checked against the student's real `todayTasks` checklist (`hasUnmatchedTaskReference`) before returning.
- **XSS & link safety:** Zero uses of `dangerouslySetInnerHTML`, `innerHTML`, or `eval(`. All external `<a href>` links use `rel="noopener noreferrer"` and are filtered through `safeExternalUrl()` (`src/lib/utils.ts`) to allow `http:` and `https:` schemes only.
- **Upload allow-lists & limits:**
  - Ask Skillo & Opportunity screenshots: `PNG`, `JPEG`, `WebP` only, `<= 2 MB` (`validateImageFile` on client + `ImagePayloadSchema` on server).
  - Portfolio attachments: `.pdf`, `.docx`, `.png` only, `<= 2 MB` (`validatePortfolioFile`), stored as blobs in browser `IndexedDB` (`skillo_portfolio_files_v1`).
- **Versioned & validated browser storage:** `localStorage` reads (`src/lib/storage.ts`, `src/lib/quiz-history.ts`) are Zod-validated with safe fallbacks on corrupted JSON, stamp/migrate `version: 1`, and guard `setItem` against `QuotaExceededError`.
- **Security headers (`next.config.ts`):** Sets `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Strict-Transport-Security`.

---

## 3. Honest Limitations

- **No authentication or cross-device sync:** Because Skillo has no login or database, anyone with physical/browser access to the same device profile can read or clear `localStorage`/`IndexedDB`. Clearing site data deletes the student's roadmap, streak, and portfolio.
- **In-memory rate limiting:** `src/lib/rate-limit.ts` uses a process-local `Map`. On multi-instance serverless deployments, rate limits apply per warm instance rather than globally across all edge nodes.
- **CSP script allowances:** `next.config.ts` includes `'unsafe-inline' 'unsafe-eval'` in `script-src` to support Next.js 15 client hydration without per-request nonce middleware.
- **`npm audit` status:**
  - `postcss <= 8.5.22` (1 moderate, 1 high via `next`): requires a breaking major upgrade to `next@16.5.0` (`npm audit fix --force`), which was intentionally not forced.
  - Dev-only test dependencies (`@vitest/mocker`, `tinypool`, `glob`, `minimatch` via `vitest` / `@vitest/coverage-v8`): require a breaking major upgrade to `vitest@5.1.2`, also not forced.
