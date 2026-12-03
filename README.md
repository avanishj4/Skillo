# Skillo — Weekly AI Career Companion

Skillo is a calm, focused weekly career companion for engineering students. Instead of overwhelming students with endless roadmaps or generic advice, Skillo pairs one weekly learning focus, one concrete project to ship, and one matched hackathon or internship—grounded in the student's skill level and weekly hours budget.

---

## Problem & Solution Mapping

| Need | How Skillo Solves It |
| :--- | :--- |
| **Personalized weekly pacing** | 4-step diagnostic + `WeeklyHoursSlider` (`2–24 hrs/week`) builds a tailored Week 1 plan (`src/components/DiagnosticIntake.tsx`). |
| **Actionable daily execution** | Interactive 3-card Fan Deck (`Today's tasks`, `This week's tasks`, `Matched opportunity`), `Start next task`, `Move to tomorrow` with 4s Undo, and deterministic `Make it lighter` (`src/components/MissionControl.tsx`, `src/lib/lighter-plan.ts`). |
| **Honest habit tracking** | Deterministic `completedDates` streak engine with local-timezone handling and neutral empty days (`src/lib/streak.ts`). |
| **Proof-of-work verification** | `Show your work` verifies GitHub repos or written proof and logs verified milestones (`src/components/ProofVerifier.tsx`, `/api/verify`). |
| **Weighted progress & practice** | `My Progress` computes weighted scores across Learning (35%), Projects (30%), Internships (20%), and Hackathons (15%), plus a 5-minute quiz with history (`src/lib/progress-config.ts`, `src/lib/quiz-history.ts`). |
| **Real opportunities & prep** | `Opportunities` displays hackathons & internships with ISO timezone deadlines, eligibility, format, verification dates, `"Closed"` handling, and `Add any opportunity` extraction (`src/components/OpportunitiesView.tsx`, `/api/opportunities/extract`). |
| **Context-aware AI mentor** | `Ask Skillo` (`/ask-skillo`) streams grounded career/study guidance with preset chips, photo/voice/text input, and off-topic guardrails (`/api/ai-help`). |

---

## Architecture & Single Source of Truth

- **Framework:** Next.js 15 (App Router, TypeScript strict mode), Tailwind CSS v4, Motion, Lucide Icons, Zod, `@google/genai` (server-side only).
- **Single Source of Truth (`src/lib/selectors.ts`):** `selectWeeklyHours`, `selectTodaySummary`, `selectWorkspaceSummary`, and `selectStudentAiContext` compute all task counts, remaining minutes, streak stats, and weighted progress from one canonical state (`CompassProvider`).
- **Score & Streak Formulas:**
  - **Overall Progress:** `0.35 * Learning + 0.30 * Projects + 0.20 * Internships + 0.15 * Hackathons` (`src/lib/progress-config.ts`).
  - **Streaks:** Derived purely from local `YYYY-MM-DD` `completedDates` and `scheduledDates` (`src/lib/streak.ts`); days with 0 scheduled tasks are neutral.
- **Persistence:** Browser `localStorage` validated and migrated on load with Zod schemas (`src/lib/schemas.ts`, `src/lib/storage.ts`).

---

## Security & Accessibility

- **Security:** `GEMINI_API_KEY` is server-side only (`.env.example` provided, `.env*` gitignored). All API routes validate inputs with Zod (including image MIME/size bounds), `/api/ai-help` and `/api/opportunities/extract` enforce per-IP sliding-window rate limits (`src/lib/rate-limit.ts`), untrusted user input is delimited against prompt injection, and `next.config.ts` sets `Content-Security-Policy` (`frame-ancestors 'none'`), `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and `Strict-Transport-Security`.
- **Accessibility:** Skip-to-content link, one `<h1>` per page, semantic landmarks, `AppModal` focus trap + `Escape` + focus restoration, `WeeklyHoursSlider` ARIA + arrow keys, `OpportunityCarousel` region/roledescription + WCAG AA contrast, `44px` minimum mobile tap targets, `prefers-reduced-motion` support, and automated `@axe-core/playwright` checks in E2E tests.

---

## Running & Testing Locally

```bash
# 1. Install dependencies
npm install

# 2. Configure environment (optional — offline deterministic fallbacks work without a key)
cp .env.example .env.local

# 3. Run development server
npm run dev

# 4. Run full verification suite
npm run typecheck
npm run lint
npm test
npm run test:coverage
npm run build
npm run test:e2e
```
