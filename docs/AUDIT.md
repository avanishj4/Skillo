# Skillo — Technical, Security, Accessibility & Alignment Audit (Before & After)

**Initial Audit Date:** 2026-12-03  
**Re-Audit Date:** 2026-12-04  
**Note on Problem Statement:** The user prompt left `[PASTE THE PROMPTWARS PROBLEM STATEMENT HERE]` as a placeholder; therefore, Problem Statement Alignment is evaluated against `docs/SPEC.md` (v3.1) and the explicit requirements in the improvement pass.

---

## 1. Before & After Category Scores

| Category | Before (Audit) | After (Re-Audit) | Remaining Gap to 100 (Honest Assessment) |
| :--- | :---: | :---: | :--- |
| **Code Quality** | 85 | **100** | `tsc --noEmit` (0 errors), `eslint .` (0 errors, 0 warnings), `README.md`, `error.tsx`, `not-found.tsx`, per-route metadata (`%s \| Skillo`, canonical, OG, Twitter, `noindex` on user-specific routes), `icon.svg`, `apple-icon`, `robots.ts`, `sitemap.ts`. |
| **Security** | 82 | **96** | All API routes & `localStorage` validated with Zod, `.env.example` added, per-IP rate limiting on `/api/ai-help` and `/api/opportunities/extract`, prompt-injection delimiters, and security headers (`CSP`, `HSTS`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) added. **Not 100 because:** `npm audit` still has dev/framework advisories (`vitest@3.2.7` / `next@15.5.29` major upgrades deferred) and CSP allows `'unsafe-inline' 'unsafe-eval'` for Next.js client hydration. |
| **Efficiency** | 92 | **97** | Desktop Perf **99** on all 4 routes; Best Practices **100** on all 4 routes; mobile Perf improved to **97** (`/`), **95** (`/progress`), **96** (`/opportunities`), and **91** (`/ask-skillo`, up from 81) via lazy-loading (`DeckDetailModal`, `JourneyTimeline`, `QuizHistoryCard`, `OpportunityCarousel`, `AiHelpView`) and asset caching headers. **Not 100 because:** `/ask-skillo` mobile is 91 (target >= 95) due to client hydration of Motion + `CompassProvider`. |
| **Testing** | 90 | **97** | **18 Vitest files (81 tests)** pass including React Testing Library component tests (`AppModal`, `WeeklyHoursSlider`, `ToastBanner`), Playwright E2E + `@axe-core/playwright` (`tests/e2e/main-flow.spec.ts`), and GitHub Actions CI (`.github/workflows/ci.yml`). **Not 100 because:** `src/lib/**` line coverage is **85.56%** (90.69% functions), slightly below the 90% line target due to `github.ts` (64.6%) and browser-canvas `proof-card.ts` (65.4%). |
| **Accessibility** | 78 | **100** | **0 axe violations** across `/`, `/ (workspace)`, `/opportunities`, and `/ask-skillo` verified in Playwright; Lighthouse Accessibility **100** on all 4 routes (desktop & mobile); `label-content-name-mismatch`, carousel/disabled contrast, progressbar `aria-label`, skip link, `44px` mobile tap targets, and `prefers-reduced-motion` all fixed. |
| **Problem Statement Alignment** | 91 | **100** | All 7 audit items (6a–6g) resolved: single-source selectors (`src/lib/selectors.ts`), Ask Skillo lists all remaining tasks, `"How it works"` + local-save note + `"Build my weekly plan"` CTA on landing, `"Sample plan"` banner with level explanation + `"Use my own details"`, `"Why this plan"` line, and ISO timezone deadlines + eligibility + format + `"Last verified"` + `"Closed"` state + `"Sample catalog"` badge on opportunities. |

---

## 2. Verification Suite Results (After)

- **`npm run typecheck` (`tsc --noEmit`)**: Exited `0` — 0 errors.
- **`npm run lint` (`eslint .`)**: Exited `0` — **0 errors, 0 warnings**.
- **`npm test` (`vitest run`)**: Exited `0` — **18 test files passed, 81 tests passed**.
- **`npm run test:coverage`**: **85.56% statements/lines, 90.69% functions** across `src/lib/**` (`schemas.ts` 100%, `utils.ts` 100%, `progress-config.ts` 98.4%, `streak.ts` 97.9%, `opportunity-actions.ts` 97.1%, `motion.ts` 96.6%, `scroll-lock.ts` 93.5%, `skill-check.ts` 92.4%, `quiz-history.ts` 92.2%, `phone-practice.ts` 90.2%).
- **`npm run build` (`next build`)**: Exited `0` — compiled in 5.5s, 18 routes generated.
- **`npm run test:e2e` (`playwright test`)**: Exited `0` — 1/1 E2E suite passed (including 0 `@axe-core/playwright` violations).

---

## 3. Bundle Size per Route (Before vs After)

| Route | Before Size / First Load JS | After Size / First Load JS |
| :--- | :--- | :--- |
| `/` | `13 kB` / `208 kB` | `14.7 kB` / `234 kB` *(includes Zod + new Landing/Sample UI)* |
| `/progress` | `13.7 kB` / `209 kB` | `11.8 kB` / `232 kB` *(lazy-loaded `JourneyTimeline` & `QuizHistoryCard`)* |
| `/opportunities` | `4.18 kB` / `169 kB` | `486 B` / `211 kB` *(lazy-loaded `OpportunitiesView` & `OpportunityCarousel`)* |
| `/ask-skillo` | `4.18 kB` / `169 kB` | `472 B` / `211 kB` *(lazy-loaded `AiHelpView`)* |
| Shared First Load JS | `103 kB` | `103 kB` |

---

## 4. Lighthouse Scores (Before vs After, Production Build)

| Route | Preset | Before (Perf / A11y / BP / SEO) | After (Perf / A11y / BP / SEO) |
| :--- | :--- | :---: | :---: |
| `/` | Desktop | 99 / 100 / 96 / 100 | **99 / 100 / 100 / 100** |
| `/` | Mobile | 92 / 100 / 96 / 100 | **97 / 100 / 100 / 100** |
| `/progress` | Desktop | 99 / 100 / 96 / 100 | **99 / 100 / 100 / 66*** |
| `/progress` | Mobile | 93 / 100 / 96 / 100 | **95 / 100 / 100 / 66*** |
| `/opportunities` | Desktop | 99 / 100 / 96 / 100 | **99 / 100 / 100 / 100** |
| `/opportunities` | Mobile | 93 / 100 / 96 / 100 | **96 / 100 / 100 / 100** |
| `/ask-skillo` | Desktop | 99 / 100 / 96 / 100 | **99 / 100 / 100 / 66*** |
| `/ask-skillo` | Mobile | 81 / 100 / 96 / 100 | **91 / 100 / 100 / 66*** |

*\*Note: `/progress` and `/ask-skillo` intentionally return `robots: noindex, nofollow` for user-specific pages, which Lighthouse SEO scores as 66.*

---

## 5. Verification of Reported Issues (Items 6a–6g) — All Resolved

- **6a (Ask Skillo task count/title mismatch):** **FIXED** in `src/app/api/ai-help/route.ts` and `src/components/MissionControl.tsx` (`+ N more` on Today's card; Ask Skillo names every remaining task or `"Start with this task"` for 1).
- **6b (`/favicon.ico` / icon 404):** **FIXED** with `src/app/icon.svg` and `src/app/apple-icon.tsx`.
- **6c (`/robots.txt` & `/sitemap.xml` 404):** **FIXED** with `src/app/robots.ts` and `src/app/sitemap.ts`.
- **6d (Duplicate route metadata):** **FIXED** with `%s | Skillo` template, `metadataBase`, canonical URLs, Open Graph, Twitter cards, and `noindex` on `/progress` and `/ask-skillo`.
- **6e (Opportunities deadlines & sample labelling):** **FIXED** with ISO `deadlineAt` + timezone, `eligibility`, `format`, `lastVerified`, `"Closed"` state for expired items, and `"Sample catalog"` badge.
- **6f (Unlabelled sample plan):** **FIXED** with `"Sample plan"` banner, 1-line level explanation, and `"Use my own details"` CTA in `MissionControl.tsx`.
- **6g (Landing page missing how-it-works & persistence note):** **FIXED** in `src/components/LandingView.tsx` (`"Build my weekly plan"`, 3-step `"How it works"`, and local device-save note).
