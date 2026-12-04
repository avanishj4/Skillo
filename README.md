# Skillo — Weekly AI Career & Learning Companion

Skillo helps **first-year computer science and engineering students** bridge the gap between starting college and shipping real projects, preparing for hackathons, and landing early internships.

## The Problem Skillo Solves

First-year CS & engineering students often face four linked problems:
1. **Roadmap overload:** Too many tutorials and conflicting paths leave students unsure what to study first alongside coursework.
2. **Schedule rigidity:** Static plans collapse when exams or labs reduce weekly study time.
3. **Disconnected practice:** Learning topics stays separated from building portfolio projects and finding beginner-friendly opportunities.
4. **No proof of work:** Small steps and projects go unverified, making hackathon team pitches and internship prep harder.

Skillo turns one verbatim student goal, a weekly hour budget, a commitment length (`1–12` months), and a short adaptive skill check into a day-by-day workspace built around realistic weekly capacity.

---

## How Each Feature Serves That Problem

| Feature | How It Helps the Student | Implementation |
| :--- | :--- | :--- |
| **Multi-step setup & adaptive skill check** | Captures the student's stream, multi-select topics, optional Projects/Hackathons tracks, `1–12` month commitment (`DurationSlider`), `2–24 hrs/week` budget (`WeeklyHoursSlider`), verbatim goal, and a 3–5 question adaptive quiz so Day 1 fits real starting ability. | [DiagnosticIntake.tsx](file:///c:/promptwars/src/components/DiagnosticIntake.tsx), [skill-check.ts](file:///c:/promptwars/src/lib/skill-check.ts) |
| **Multi-month Roadmap (`Roadmap -> Months -> Weeks -> Days -> Tasks`)** | Breaks long-term goals into expandable months, weekly goals, distinct daily themes, and just-in-time next-day task generation instead of dumping hundreds of unscheduled tasks at once. | [RoadmapModal.tsx](file:///c:/promptwars/src/components/RoadmapModal.tsx), [roadmap.ts](file:///c:/promptwars/src/lib/roadmap.ts) |
| **Home daily workspace & Fan Deck** | Shows one focused active day (`Today's tasks`, `This week's tasks`, `Matched opportunity`), lets students complete tasks cleanly, `"Move to tomorrow"` with 4-second Undo, and advance with `"Start Day N+1"`. | [MissionControl.tsx](file:///c:/promptwars/src/components/MissionControl.tsx), [DeckDetailModal.tsx](file:///c:/promptwars/src/components/DeckDetailModal.tsx) |
| **`Make it lighter` plan adjustment** | Offers Option A (deterministic auto-reduction keeping streak-critical work) and Option B (reason + custom rule selection with live task/minute preview) while feeding difficulty adaptation signals into future weeks. | [LighterChooserModal.tsx](file:///c:/promptwars/src/components/LighterChooserModal.tsx), [lighter-plan.ts](file:///c:/promptwars/src/lib/lighter-plan.ts) |
| **`Show your work` verification & Proof Card** | Verifies GitHub repositories or written reflections/screenshots into logged milestones and exportable proof cards. | [ProofVerifier.tsx](file:///c:/promptwars/src/components/ProofVerifier.tsx), [github.ts](file:///c:/promptwars/src/lib/github.ts) |
| **`My Progress`, Quiz History & `Portfolio`** | Tracks weighted progress (`0.35 Learning + 0.30 Projects + 0.20 Internships + 0.15 Hackathons`), streaks on local calendar dates, 5-minute quiz practice + phone practice, and local project/hackathon entries with GitHub validation and IndexedDB file attachments (`PDF`/`DOCX`/`PNG`). | [progress/page.tsx](file:///c:/promptwars/src/app/progress/page.tsx), [PortfolioView.tsx](file:///c:/promptwars/src/components/PortfolioView.tsx), [streak.ts](file:///c:/promptwars/src/lib/streak.ts) |
| **`Opportunities` & Team Pitch prep** | Curated hackathon and internship discovery with fit scoring, ISO deadline tracking, filter/sort controls, `"Add any opportunity"` text/screenshot extraction, portfolio repo/file reuse, and quick teammate pitch generation. | [OpportunitiesView.tsx](file:///c:/promptwars/src/components/OpportunitiesView.tsx), [opportunity-actions.ts](file:///c:/promptwars/src/lib/opportunity-actions.ts) |
| **`Ask Skillo` grounded study mentor** | Streaming study assistant grounded in the canonical student context (`selectStudentAiContext`) so it references actual active checklist tasks rather than invented work, with image upload and quick prompts. | [AiHelpView.tsx](file:///c:/promptwars/src/components/AiHelpView.tsx), [selectors.ts](file:///c:/promptwars/src/lib/selectors.ts) |

---

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript (`strict: true`)
- **UI & Motion:** Tailwind CSS v4, Motion (`motion/react` with `MotionConfig reducedMotion="user"`), Lucide Icons
- **Validation & AI:** Zod v4 (`src/lib/schemas.ts`), `@google/genai` (server-side API routes only)
- **Persistence:** Client-side `localStorage` (versioned & schema-validated in `src/lib/storage.ts`), `sessionStorage` onboarding draft recovery, `IndexedDB` (`skillo_portfolio_files_v1`), and static curated catalogs (`data/hackathons-cache.json`, `data/internships-cache.json`)
- **Testing & Quality:** Vitest v3, React Testing Library, JSDOM, ESLint 9 (`eslint-config-next` + `eslint-plugin-jsx-a11y` strict rules), Playwright + `@axe-core/playwright` (installed for optional E2E runs)

---

## Local Setup & Scripts

### Prerequisites
- Node.js 20+ and `npm`

### Environment Configuration
Copy `.env.example` to `.env.local` (never commit `.env*` files):

```bash
cp .env.example .env.local
```

Variables in `.env.example`:
- `GEMINI_API_KEY`: Server-side Gemini API key (optional — deterministic offline fallbacks operate across planning, verification, opportunity extraction, and mentor routes if unset)
- `GEMINI_MODEL`: Optional model override (defaults to `gemini-2.5-flash`)
- `GITHUB_TOKEN`: Optional GitHub token to raise API rate limits during repository verification
- `NEXT_PUBLIC_SITE_URL`: Optional public canonical URL for metadata, `robots.txt`, and `sitemap.xml`

### Commands

```bash
npm install            # Install dependencies
npm run dev            # Start local Next.js dev server
npm run build          # Build production bundle
npm run start          # Serve built app
npm run typecheck      # Run TypeScript compiler (tsc --noEmit)
npm run lint           # Run ESLint (eslint . with strict jsx-a11y)
npm test               # Run Vitest unit & integration test suite
npm run test:coverage  # Run Vitest with V8 coverage
npm run check          # Run typecheck, lint, test, and build in sequence
npm run test:e2e       # Optional Playwright end-to-end & axe checks
```

---

## Security, Testing & Accessibility Summary

- **Security (`docs/SECURITY.md`):** No secrets in `NEXT_PUBLIC_*` or client code; every `/api/*` route enforces per-IP sliding-window rate limiting, Zod request size/length checks, `AbortController` / Gemini timeouts, `<untrusted_user_input>` prompt-injection delimiters, Zod validation on model outputs, and safe error messages without stack traces. External links pass through `safeExternalUrl()` (`http:`/`https:` only + `rel="noopener noreferrer"`), image/portfolio uploads enforce allow-listed MIME types/extensions and `2 MB` size caps, `localStorage` reads are Zod-validated and version-stamped (`version: 1`), and `next.config.ts` sets `Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, and `Strict-Transport-Security`.
- **Testing:** Deterministic unit and integration tests under `tests/` cover schema boundaries, storage migration/corruption recovery, roadmap generation/progression, single-source-of-truth state updates across Home/Progress/Ask Skillo, and API route validation/rate limits with offline/mocked AI responses. Run `npm test` or `npm run check` to verify.
- **Accessibility (WCAG 2.2 AA target):** Skip-to-content link, landmark structure, single `<h1>` per view, `AppModal` focus trap/Escape/focus restoration, strict `eslint-plugin-jsx-a11y` zero-warning compliance, keyboard arrow navigation on sliders, `role="radiogroup"` options, `role="tablist"` controls, and Opportunity carousel, `aria-live="polite"` status announcements, verified text contrast, `>= 44px` tap targets, and `prefers-reduced-motion` support (`transform`/`opacity` animations only).

---

## Honest Limitations

- **Device-local storage only:** Skillo has no login, backend database, or cross-device sync. Roadmaps, progress, and portfolio attachments stay in the current browser (`localStorage` + `IndexedDB`); clearing browser site data removes them.
- **Per-instance rate limiting:** `src/lib/rate-limit.ts` stores IP windows in process memory, which resets across server restarts or separate serverless instances rather than sharing state in an external store like Redis.
- **Static opportunity base catalog:** Built-in hackathons and internships come from local JSON files (`data/hackathons-cache.json`, `data/internships-cache.json`) supplemented by user-submitted `"Add opportunity"` entries; expired deadlines are sorted to the bottom and labeled `"Closed"`, rather than live-scraped from external sites.
- **Offline AI fallback behavior:** When `GEMINI_API_KEY` is missing, rate-limited upstream, or fails output validation, API routes fall back to deterministic rule-based schedules, checklists, or guidance instead of live LLM generation.
- **Advisories noted in `npm audit`:** Fixing remaining transitive advisories in `next` (`postcss <=8.5.22`) or dev-only `vitest` (`esbuild`/`vite`) requires breaking major upgrades (`next@16+` / `vitest@5+`), documented in [docs/SECURITY.md](file:///c:/promptwars/docs/SECURITY.md) rather than forced automatically.
