# AGENTS.md

## Project Overview
**Skillo** is an AI-assisted career and learning roadmap companion built for first-year computer science and engineering students. It turns a student's goal, available weekly hours, and skill check into a multi-month roadmap (`Roadmap -> Months -> Weeks -> Days -> Tasks`), a daily/weekly workspace on Home (`/`), progress tracking (`/progress`), curated hackathons & internships (`/opportunities`), and a grounded study assistant (`/ask-skillo`).

**Tech Stack:**
- **Framework:** Next.js 15 (App Router, TypeScript)
- **Styling & UI:** Tailwind CSS v4 (`src/app/globals.css`), `shadcn` structure (`components.json` -> `src/components/ui/`), `motion`, `lucide-react`
- **Validation & AI:** `zod`, `@google/genai` (server-side API routes only)
- **Persistence:** Client-side `localStorage` + `IndexedDB` (`skillo_portfolio_files_v1`) + static JSON catalogs (`data/hackathons-cache.json`, `data/internships-cache.json`)
- **Testing & Quality:** Vitest + React Testing Library, Playwright + `@axe-core/playwright`, ESLint 9, TypeScript (`tsc --noEmit`)

## Commands
- `npm run dev` — Start local Next.js dev server
- `npm run build` — Production build (`next build`)
- `npm run start` — Serve production build
- `npm run lint` — Run ESLint (`eslint .`, must pass with 0 warnings)
- `npm run typecheck` — Run TypeScript type check (`tsc --noEmit`)
- `npm test` — Run Vitest unit/component tests (`vitest run`)
- `npm run test:coverage` — Run Vitest with V8 coverage
- `npm run check` — Run `typecheck`, `lint`, `test`, and `build` together
- `npm run test:e2e` — Run Playwright E2E and axe accessibility checks

## Core Rules
- **Simple, clean, minimal UI:** Spacious layout, progressive disclosure, flat solid-fill surfaces, zero borders/outlines or translucent tints on cards, chips, or badges.
- **No AI-looking copy or decoration:** Zero emojis, zero decorative icons, zero generic sparkle motifs, zero gradients-for-the-sake-of-it, and plain, direct interface copy.
- **Smooth animations:** Animate `transform` and `opacity` only (GPU-composited, zero layout shift) using `src/lib/motion.ts` curves/durations.
- **Reduced motion:** Strictly respect `prefers-reduced-motion` (`prefersReducedMotion()` and CSS media queries) across all transitions and loops.
- **Accessibility basics:** Maintain WCAG AA contrast (`>= 4.5:1`), `44px` minimum tap targets, visible `:focus-visible` rings, keyboard navigation, focus trapping/restoration in modals, `aria-describedby` helper captions, and `aria-live="polite"` announcements.

## Workflow Instructions
1. Read `docs/DESIGN.md`, `docs/SPEC.md`, and `docs/PROGRESS.md` before making any change.
2. Ask the user before deleting data, resetting persisted user state, or changing anything outside the explicit request.
3. Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` after code changes to verify nothing broke.
