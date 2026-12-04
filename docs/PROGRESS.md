# Skillo — Project Progress & Architecture Handover

## 1. Feature Status (v1 through v4.1)

| Version / Feature | Status | Notes & Key Files |
| :--- | :--- | :--- |
| **v1: Core Foundation & API Routes** | Done | Next.js 15 + TS + Tailwind v4 + Vitest scaffold; domain types (`src/lib/types.ts`); Gemini structured JSON client with fallback (`src/lib/gemini.ts`); 5-step deterministic GitHub check (`src/lib/github.ts`); API routes `/api/diagnose`, `/api/replan`, `/api/verify`, `/api/hackathons`. |
| **v2: Desktop-First UI & Onboarding** | Done | Stepped onboarding (`DiagnosticIntake.tsx`), tabbed task modal, profile editor (`ProfileCard.tsx`), 4-question practice (`PhonePracticeModal.tsx`), focus topic selection (`FocusTopicSelector.tsx`), plain-language copy (`src/lib/copy.ts`). |
| **v3 / v3.1: Design System, Fan Deck, Streak & Routes** | Done | Coolors WCAG AA palette (`globals.css`), shared `Badge`/`Indicator`/`AppModal`/`ToastBanner`, 4-route shell (`/`, `/progress`, `/opportunities`, `/ask-skillo` with `/ai-help` redirect), `FanDeckCard` + `DeckDetailModal`, deterministic `localStorage` streak (`src/lib/streak.ts`) + `TopBar` 3D Logo Easter Egg, `WeeklyHoursSlider`, Quiz History (`src/lib/quiz-history.ts`, `QuizHistoryCard.tsx`), `OpportunityCarousel.tsx`, `/api/opportunities/extract`, `/api/ai-help` streaming. |
| **Security, A11y, Perf & Audit Pass** | Done | CSP & security headers (`next.config.ts`), Zod schemas (`src/lib/schemas.ts`), per-IP rate limiting (`src/lib/rate-limit.ts`), lazy-loaded modals/views, Playwright E2E + `@axe-core/playwright` (`tests/e2e/main-flow.spec.ts`), CI workflow (`.github/workflows/ci.yml`), `docs/AUDIT.md`. |
| **v4: Multi-Month Roadmap, Day N+1, Two-Mode Lighter & Portfolio** | Done | Multi-select topics + Projects/Hackathons tracks (`FocusTopicSelector.tsx`), `DurationSlider` (`1, 3, 6, 9, 12` months), top-down `Roadmap -> Months -> Weeks -> Days -> Tasks` (`src/lib/roadmap.ts`, `/api/roadmap/week`), lazy week/day generation, non-destructive legacy sprint migration, `"Start Day N+1"` flow (`MissionControl.tsx`, `src/lib/schedule.ts`), zigzag pinned `RoadmapModal.tsx`, two-mode `LighterChooserModal.tsx` + `roadmap.adaptationSignals`, `PortfolioView.tsx` + IndexedDB binary attachments (`src/lib/portfolio-files.ts`) + `"Use from portfolio"` picker in Opportunities. |
| **v4.1: QA Root-Cause Fix Pass** | Done | Grounded Ask Skillo in `roadmap.currentDay` via `selectStudentAiContext` (`src/lib/selectors.ts`) + server-side validation in `/api/ai-help`; widened `OpportunityCarousel` spacing (`±340px`); preserved verbatim `goal` separate from `streamLabel`; enforced unique consecutive daily themes per week (`src/lib/roadmap.ts`). |

---

## 2. Key Architectural Decisions

- **Client-first persistence without a backend DB:** Keeps onboarding frictionless for first-year students (`localStorage` + `IndexedDB` for binary files). All `localStorage` reads are Zod-validated with safe fallbacks (`src/lib/storage.ts`).
- **Top-down Roadmap projected into `WeeklySprint`:** `Roadmap` is the canonical v4 plan structure, while `projectActiveSprint` keeps `sprint` synced so Home, Ask Skillo, Verification, Progress, and Streak read from one source of truth.
- **Lazy day generation + deterministic fallbacks:** Generating only Week 1 days at onboarding (and future weeks on demand) keeps transitions under 20ms and ensures the app works offline or without `GEMINI_API_KEY`.
- **Two-storage Portfolio split:** Metadata lives in `localStorage` (`skillo_portfolio_v1`) while `PDF`/`DOCX`/`PNG` blobs (`<= 2 MB`) live in `IndexedDB` (`skillo_portfolio_files_v1`) to avoid `localStorage` quota limits.
- **Four top-level routes:** Portfolio was placed as an `"Overview | Portfolio"` tab inside `/progress` rather than adding a fifth nav route, keeping `TopBar` and `BottomNav` clean.

---

## 3. Data Model & Persistence Summary

### `localStorage` Keys (`src/lib/storage.ts`)
- `compass_profile` — `StudentProfile` (name, stream, `streamLabel`, verbatim `goal`, `topics[]`, `includeProjects`, `includeHackathons`, `durationMonths`, `hoursPerWeek`, `level`, `skillRadar`, `githubUsername`, `githubSummary`)
- `compass_sprint` — `WeeklySprint` (active week projection: `weekNumber`, `focusTheme`, `hoursBudget`, `skillTask`, `projectMilestone`, `matchedOpportunity`)
- `compass_logs` — `VerificationLog[]` (proof verification history & radar deltas)
- `skillo_roadmap_v1` — `Roadmap` (`id`, verbatim `goal`, `topics[]`, `durationMonths`, `weeklyHours`, `totalHoursEstimate`, `level`, `currentMonthIndex`, `currentWeekIndex`, `currentDayIndex`, `adaptationSignals`, `completed`, `months[]` -> `weeks[]` -> `days[]` -> `tasks[]`)
- `skillo_completed_dates` & `skillo_scheduled_dates` — `string[]` of local `YYYY-MM-DD` dates for deterministic streak calculation
- `skillo_saved_opportunities` — `SavedOpportunityEntry[]` (`id`, `type`, `status`: `"saved" | "prepared" | "applied"`, `updatedAt`)
- `skillo_custom_opportunities` — `MatchedOpportunity[]` (user-added or extracted opportunities)
- `skillo_quiz_history_v1` — `QuizHistoryStore` (`version: 1`, up to 50 `QuizAttempt` records)
- `skillo_portfolio_v1` — `PortfolioStore` (`version: 1`, `projects: PortfolioProjectItem[]`, `hackathons: PortfolioHackathonItem[]`)

### `IndexedDB` (`src/lib/portfolio-files.ts`)
- Database: `skillo_portfolio_files_v1`, object store: `attachments`, keyed by `PortfolioAttachmentMeta.id` (with in-memory Map fallback for SSR/tests).

---

## 4. Known Issues & Open Questions

- **Coverage gap in 2 utility modules:** Overall `src/lib/**` line coverage is ~85.6% (`docs/AUDIT.md`); `src/lib/github.ts` and browser-canvas `src/lib/proof-card.ts` have lower coverage than core domain modules.
- **CSP `'unsafe-inline' 'unsafe-eval'`:** Required by Next.js client hydration in `next.config.ts`; strict nonce-based CSP is not yet configured.
- **Static opportunity catalogs:** `data/hackathons-cache.json` and `data/internships-cache.json` are static JSON files; expired items rely on UI `"Closed"` state rather than live scraping.
- **Device-local data:** Clearing browser storage wipes `Roadmap`, `Portfolio`, and `Streak` (no cloud sync/auth yet).

---

## 5. Next Steps (Priority Order)

1. **Keep tests & E2E green on v4/v4.1:** Expand Vitest and Playwright coverage for v4.1 fixes (Ask Skillo active-day grounding, verbatim goal persistence, carousel spacing, and unique daily themes).
2. **Raise `src/lib/github.ts` & `src/lib/proof-card.ts` unit test coverage** to bring `src/lib/**` above 90% line coverage.
3. **Refresh opportunity catalogs** (`data/hackathons-cache.json`, `data/internships-cache.json`) with current deadlines and verified links.
4. **Optional export/backup:** Consider JSON export/import for `CompassState` + `Roadmap` so students can move devices without losing progress.

---

## 6. Final Hardening Log (`final-hardening` branch)

- **Phase 1 (Security) — Done:**
  - Branched `final-hardening` from `main` (and ignored `coverage/` & `test-results/` in `.gitignore`).
  - Added uniform Zod request & AI-output validation, input size limits, per-IP sliding-window rate limiting (`checkRateLimit`), and `AbortSignal` timeouts (`10s` JSON, `15s` streaming) across all 7 API routes and `src/lib/gemini.ts`, plus `<untrusted_user_input>` prompt isolation in `diagnoseAndPlan` and `replanDiff`.
  - Added client-side image validation (`validateImageFile`: PNG/JPEG/WebP, `<= 2 MB`) in `AiHelpView.tsx` and `OpportunitiesView.tsx`, and `safeExternalUrl()` (`http:`/`https:` only) across all external links (`DeckDetailModal.tsx`, `JourneyTimeline.tsx`, `OpportunitiesView.tsx`, `PortfolioView.tsx`, `gemini.ts`, `extract/route.ts`).
  - Added backwards-compatible `version: 1` stamping and `QuotaExceededError` guards in `src/lib/storage.ts`.
  - Documented threat model, protections, `npm audit` major-upgrade findings (`next@16.5.0`, `vitest@5.1.2`), and honest limits in [docs/SECURITY.md](file:///c:/promptwars/docs/SECURITY.md).
  - Verified: `npm run typecheck`, `npm run lint`, `npm test` (25 files, 110 tests), and `npm run build` all exited 0.
- **Phase 2 (Correctness & Edge Cases) — Done:**
  - Added double-click/in-flight locks across `handleStartNextDay`, `handleReplan`, `handleUpdatePlanFromProfile`, `DiagnosticIntake` (`submitOnboarding`), `ProofVerifier`, `OpportunitiesView`, and `DeckDetailModal`.
  - Fixed final-day silent task deletion in `applyCustomLighterToRoadmap`, synced `LighterChooserModal` Option A preview with `activeDayTasks`, and prevented duplicate IDs in `moveRoadmapTaskToTomorrow`.
  - Fixed empty-day `"Moved to tomorrow"` state in `MissionControl` & `DeckDetailModal` so moving all day tasks still permits `"Start Day N+1"`.
  - Added `sessionStorage` draft persistence (`skillo_onboarding_draft_v1`) in `DiagnosticIntake` for mid-flow refresh resilience and added client `maxLength` guards across onboarding, profile, proof, portfolio, and Ask Skillo inputs.
  - Unified `AARAV_DEMO_PROFILE` metadata (`topics`, `focusTopic`, `streamLabel`, `durationMonths`) and legacy profile hydration in `CompassProvider`, and hardened `hasUnmatchedTaskReference` for backticked task references.
  - Verified: `npm run typecheck`, `npm run lint` (0 warnings), `npm test` (25 files, 110 tests), and `npm run build` all exited 0.
- **Phase 3 (Code Quality) — Done:**
  - Centralized API rate-limiting, JSON body parsing, and uniform error responses in [src/lib/api-utils.ts](file:///c:/promptwars/src/lib/api-utils.ts) across all 7 API routes.
  - Removed unsafe `as unknown as` casts in `AiHelpView.tsx`, `storage.ts`, and `roadmap.ts`, eliminated duplicate `localToday` helper in `roadmap.ts` (reusing `toLocalDateKey`), and removed dead import/noop in `lighter-plan.ts`.
  - Added [SectionErrorBoundary.tsx](file:///c:/promptwars/src/components/SectionErrorBoundary.tsx) around workspace views inside [WorkspaceShell.tsx](file:///c:/promptwars/src/components/WorkspaceShell.tsx) plus root [global-error.tsx](file:///c:/promptwars/src/app/global-error.tsx).
  - Added `.prettierrc.json` and single `"check"` script (`typecheck && lint && test && build`) in `package.json`.
  - Verified: `npm run check` passed with 0 errors and 0 warnings.
- **Phase 4 (Testing) — Done:**
  - Extracted pure `filterAndSortOpportunities` into [src/lib/opportunity-actions.ts](file:///c:/promptwars/src/lib/opportunity-actions.ts) (fixing `"closing-soon"` sorting to place expired items last using `deadlineAt`).
  - Fixed same-tick double-click race in `CompassProvider` (`handleStartNextDay` 400ms lock via `lastStartDayAtRef`).
  - Added [tests/lib/phase4-edge-cases.test.ts](file:///c:/promptwars/tests/lib/phase4-edge-cases.test.ts) (9 unit/edge-case tests) and [tests/components/integration-flows.test.tsx](file:///c:/promptwars/tests/components/integration-flows.test.tsx) (3 integration tests with `CompassProvider` + mocked/offline AI).
  - Verified: `npm run typecheck`, `npm run lint` (0 warnings), `npm run test:coverage` (**27 files, 122 tests passed**; `src/lib/**` coverage **89.98% lines, 92.30% functions**), and `npm run build` all exited 0.
- **Phase 5 (Accessibility — WCAG 2.2 AA) — Done:**
  - Enabled strict `eslint-plugin-jsx-a11y` rules in [eslint.config.mjs](file:///c:/promptwars/eslint.config.mjs) and fixed mobile horizontal overflow cleanly with `overflow-x: clip` in [src/app/globals.css](file:///c:/promptwars/src/app/globals.css).
  - Hardened [src/components/ui/modal.tsx](file:///c:/promptwars/src/components/ui/modal.tsx) focus visibility filtering (`getComputedStyle` + `[aria-hidden="true"]`) and opener focus restoration, and added `prefersReducedMotion()` guards in [src/components/DeckDetailModal.tsx](file:///c:/promptwars/src/components/DeckDetailModal.tsx).
  - Removed `autoFocus`, added `role="radio"` / `aria-checked`, and wired `ArrowLeft`/`ArrowRight`/`ArrowUp`/`ArrowDown` + `Home`/`End` keyboard navigation across `role="radiogroup"` options ([DiagnosticIntake.tsx](file:///c:/promptwars/src/components/DiagnosticIntake.tsx), [PhonePracticeModal.tsx](file:///c:/promptwars/src/components/PhonePracticeModal.tsx), [ProfileCard.tsx](file:///c:/promptwars/src/components/ProfileCard.tsx)) and all 5 `role="tablist"` controls using `handleTabListKeyDown` in [src/lib/utils.ts](file:///c:/promptwars/src/lib/utils.ts).
  - Moved interactive keyboard handlers off non-interactive `<section>` wrappers onto interactive controls in [OpportunityCarousel.tsx](file:///c:/promptwars/src/components/OpportunityCarousel.tsx) and [fan-deck-card.tsx](file:///c:/promptwars/src/components/ui/fan-deck-card.tsx); linked profile validation errors via `aria-invalid`/`aria-describedby`; added `aria-live="polite"` in [ProgressMetricCard.tsx](file:///c:/promptwars/src/components/ProgressMetricCard.tsx); fixed translucent white ink contrast (`text-white`) and raised small action buttons (`toast.tsx`, `DeckDetailModal.tsx`, `FocusTopicSelector.tsx`, `AiHelpView.tsx`, `PortfolioView.tsx`) to `>= 44px` touch targets.
  - Verified: `npm run check` (`typecheck`, `lint` with 0 warnings, `27 files / 122 tests`, `next build`) exited 0.
- **Phase 6 (Efficiency) — Done:**
  - Moved `downloadPortfolioAttachment` from [src/components/PortfolioView.tsx](file:///c:/promptwars/src/components/PortfolioView.tsx) into [src/lib/portfolio-files.ts](file:///c:/promptwars/src/lib/portfolio-files.ts) so [src/components/OpportunitiesView.tsx](file:///c:/promptwars/src/components/OpportunitiesView.tsx) no longer statically pulls the `PortfolioView` module into the `/opportunities` dynamic chunk.
  - Added timeout refs and unmount cleanup in [src/components/ProfileCard.tsx](file:///c:/promptwars/src/components/ProfileCard.tsx) (`savedNoticeTimerRef`, `focusReturnTimerRef`) and [src/components/PortfolioView.tsx](file:///c:/promptwars/src/components/PortfolioView.tsx) (`downloadNoticeTimerRef`).
  - Debounced `sessionStorage` onboarding draft serialization (`180ms` + cleanup) in [src/components/DiagnosticIntake.tsx](file:///c:/promptwars/src/components/DiagnosticIntake.tsx) to avoid blocking keystrokes on JSON writes.
  - Verified all existing animations (`src/app/globals.css`, `src/lib/motion.ts`) animate `transform`/`opacity` cleanly and all heavy modals/charts (`DiagnosticIntake`, `ProofVerifier`, `RoadmapModal`, `DeckDetailModal`, `LighterChooserModal`, `PhonePracticeModal`, `TeammatePitchModal`, `JourneyTimeline`, `QuizHistoryCard`, `PortfolioView`, `OpportunityCarousel`, `OpportunitiesView`, `AiHelpView`) are lazy-loaded via `next/dynamic`.
  - Bundle check (`npm run build`): Shared First Load JS stayed `103 kB`; route First Load JS stayed at `/` `248 kB`, `/progress` `250 kB`, `/opportunities` `227 kB`, `/ask-skillo` `227 kB`. Verified `npm run check` exited 0.
- **Phase 7 (Problem Alignment & Docs) — Done:**
  - Rewrote [README.md](file:///c:/promptwars/README.md) with problem statement, target audience (`first-year CS and engineering students`), feature-to-problem mapping for v4/v4.1 flows, tech stack, `.env.example` variables (`GEMINI_API_KEY`, `GEMINI_MODEL`, `GITHUB_TOKEN`, `NEXT_PUBLIC_SITE_URL`), commands including `npm run check`, security/testing/accessibility summaries, and honest limitations.
  - Updated [AGENTS.md](file:///c:/promptwars/AGENTS.md) and [docs/SPEC.md](file:///c:/promptwars/docs/SPEC.md) to document `npm run check` and strict `jsx-a11y` lint.
  - Tightened first-use hero subtitle copy in [src/components/LandingView.tsx](file:///c:/promptwars/src/components/LandingView.tsx) so target audience and day-by-day value proposition are clear on arrival without restyling or adding features.
- **Release / Merge — Done:**
  - Merged `final-hardening` into `main` (`d4b4381`) and pushed to `origin/main` (`https://github.com/avanishj4/Skillo.git`). All docs ([README.md](file:///c:/promptwars/README.md), [AGENTS.md](file:///c:/promptwars/AGENTS.md), [docs/SPEC.md](file:///c:/promptwars/docs/SPEC.md), [docs/SECURITY.md](file:///c:/promptwars/docs/SECURITY.md), [docs/PROGRESS.md](file:///c:/promptwars/docs/PROGRESS.md)) are up to date.
