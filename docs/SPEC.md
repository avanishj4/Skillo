# Skillo (CareerOS) — v3.1 Product & Design Specification

**Product:** Skillo (Weekly AI Career Companion)  
**Stack:** Next.js 15 (App Router, TypeScript), Tailwind CSS v4, shadcn structure (`components.json` -> `src/components/ui`), `motion`, `lucide-react` (sparingly), `@google/genai` (server route handlers only), Vitest  
**Persistence:** Client-side `localStorage` (`CompassState`) + curated static datasets (`data/hackathons-cache.json`, `data/internships-cache.json`)

---

## 1. Universal Design Principles

- **Clean, minimal, spacious, organized:** Larger containers, larger readable type (`17px` body base, generous whitespace), progressive disclosure—show only what the student needs right now and reveal depth on interaction.
- **No AI-slop:** Zero emojis, zero decorative icons, zero gradients-for-the-sake-of-it, zero glassmorphism, zero generic sparkle motifs.
- **Zero outlines / translucent tints on surfaces:** No borders or outlines on chips, badges, status labels, or cards. Depth and hierarchy come strictly from **spacing and solid fill contrast**, never hairline strokes or translucent washes.
- **Shared primitives:** One shared `Badge` (`src/components/ui/badge.tsx`) and one shared `Indicator` (`src/components/ui/indicator.tsx`) reused across every surface (status, level, deadline, streak, progress, diff tags). Old ad-hoc badge/chip markup is removed.
- **Motion:** Smooth, stable, interruptible (`transform` and `opacity` only, `src/lib/motion.ts`: durations 180–320ms for UI and up to 450ms for shared-element expansions, `cubic-bezier(0.22, 1, 0.36, 1)` enter curve, `cubic-bezier(0.4, 0, 1, 1)` exit curve, well-damped `CARD_SPRING` for card/carousel movement, zero layout shift, full `prefers-reduced-motion` support).
- **Shared Modal / Sheet (`src/components/ui/modal.tsx`) & Undo Toast (`src/components/ui/toast.tsx`):** Every popup uses `AppModal` with coloured header band, scrollable body only, fixed footer, focus trap/restoration, scrollbar-gutter-safe body scroll lock (`src/lib/scroll-lock.ts`), Esc/backdrop dismissal, and mobile bottom-sheet drag-to-dismiss. Action feedback uses the bottom-centre dark-teal `ToastBanner` with 4s Undo (`aria-live="polite"`, replaces rather than stacks).

---

## 2. Color Theme & WCAG AA Tokens

**Source Palette:** [Coolors](https://coolors.co/c6d4ff-7a82ab-307473-12664f-2dc2bd)  
- **Periwinkle:** `#C6D4FF`  
- **Slate:** `#7A82AB`  
- **Teal:** `#307473`  
- **Deep Green:** `#12664F`  
- **Aqua:** `#2DC2BD`

### Derived Neutrals & Verified Contrast Pairs (WCAG AA >= 4.5:1)

| Token | Hex | Ink Token | Contrast | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `--color-bg-canvas` | `#F4F7FF` | `#0D2622` (`--color-text-primary`) | `14.87:1` | Page canvas (periwinkle-tinted off-white) |
| `--color-bg-surface` | `#FFFFFF` | `#0D2622` (`--color-text-primary`) | `15.94:1` | Elevated panels, inputs, detail modal |
| `--color-text-secondary` | `#213B37` | on `#F4F7FF` / `#FFFFFF` | `11.23:1` | Body copy, descriptions |
| `--color-text-muted` | `#475E5B` | on `#F4F7FF` / `#FFFFFF` | `6.49:1` | Supporting labels, timestamps |
| `--color-periwinkle` | `#C6D4FF` | `#0D2622` | `10.83:1` | Card surface / Learning tint / soft pills |
| `--color-periwinkle-soft` | `#E5ECFF` | `#0D2622` | `13.49:1` | Subtle container surface, preset chips |
| `--color-aqua` | `#2DC2BD` | `#0D2622` | `7.26:1` | Accent highlight / Opportunity card surface |
| `--color-aqua-soft` | `#DEF5F4` | `#0D2622` | `14.02:1` | Soft aqua surface / active nav pill |
| `--color-slate` | `#7A82AB` | *Graphic/large only* | — | Muted graphic tracks (never small white/dark body text directly on `#7A82AB`) |
| `--color-slate-soft` | `#E9ECF5` | `#0D2622` | `13.50:1` | Neutral flat chips, secondary surfaces |
| `--color-teal` | `#307473` | `#FFFFFF` | `5.42:1` | Primary brand action, active buttons |
| `--color-teal-soft` | `#E1EFEF` | `#0D2622` | `13.51:1` | Secondary surface / active indicator well |
| `--color-deep-green` | `#12664F` | `#FFFFFF` | `6.91:1` | Verified / Complete / hover dark primary |
| `--color-deep-green-soft` | `#DFF0EA` | `#0D2622` | `13.50:1` | Completed task surface / verified badge |
| `--color-urgent-bg` | `#FCE4E4` | `#7F1D1D` | `8.28:1` | Urgent deadlines (`<= 3 days`), errors |

**Contrast Rules:** Always dark teal-ink (`#0D2622`) on Periwinkle, Aqua, and all `*-soft` surfaces; always `#FFFFFF` on Teal (`#307473`) and Deep Green (`#12664F`); never white text on Slate (`#7A82AB`) or Aqua (`#2DC2BD`).

---

## 3. Navigation & Multi-Route Architecture

Four top-level routes sharing `localStorage` state (`CompassState`), rendered with a sticky `TopBar` (desktop nav + Logo Easter Egg + menu) and mobile `BottomNav` (`lg:hidden`):

1. **`/` — This Week** (Landing + Onboarding when no profile/sprint exists; Fan Deck workspace once onboarded)
2. **`/progress` — My Progress** (Overall weighted score, 4 individual progress cards, Streak card, Editable Student Profile, What You Shipped timeline)
3. **`/opportunities` — Opportunities** (Segmented control: `Hackathons | Internships`, 3D perspective carousel + Saved items row, Add Any Opportunity flow, detail modal, internship prep actions)
4. **`/ask-skillo` — Ask Skillo** (`/ai-help` redirects to `/ask-skillo`; context-aware Skillo study & career assistant with preset chips, sideways-expanding `+` menu for Photo/Voice/Type, and streaming thread)

---

## 4. Feature Specifications

### 4.1 Landing Page (`/`, pre-onboarding)
- Clean, calm hero with generous whitespace: large headline, one concise sub-line, one primary CTA (`Start your plan`), plus a quiet secondary action (`Try a sample plan`).
- **2–3 calm, slow looping motion elements** (`transform` & `opacity` only, 60fps, directly depicting Skillo):
  1. A minimal roadmap path line + milestone nodes drawing smoothly (`stroke-dashoffset` / `scaleX` or `opacity`).
  2. A compact 3-card stack gently fanning and settling.
  3. A calm checklist row ticking itself and settling.
- Strictly respects `prefers-reduced-motion` (static final settled state).

### 4.2 Main Page (`/`): Fan Deck & Expandable Detail Window
- **shadcn setup:** `components.json` configured with `"@/components/ui"` -> `src/components/ui/`.
- **`src/components/ui/fan-deck-card.tsx`:** Adapted from the Fan Deck component for the 3 core cards:
  1. **Today's tasks** (checklist items scheduled for today across Learn, Project, and Internship Prep; solid Periwinkle `#C6D4FF` surface with `#0D2622` ink).
  2. **This week's tasks** (weekly Learn & Project roadmap objectives and remaining milestones; solid Teal `#307473` surface with `#FFFFFF` ink).
  3. **Matched opportunity** (pinned Hackathon or Internship for this week; solid Aqua `#2DC2BD` surface with `#0D2622` ink).
- **Art slot:** Minimal solid-tone geometric/numeric progress mark built from tokens (e.g., large tabular completion figure `2/3` or `Week 1`), zero Unsplash photos, no unnecessary icons.
- **Deck & Primary Actions (`src/components/ui/fan-deck-card.tsx`, `src/lib/schedule.ts`, `src/lib/lighter-plan.ts`):**
  - Hover, fan, and lift run purely on CSS variable-driven `transform` transitions (`--ease-enter` on open, `--ease-exit` on close, `--ease-spring` on lift-to-top) with debounced pointer hover and swipe-vs-click protection. Shared-element `layoutId` expansion opens `DeckDetailModal` with matching reverse on close.
  - **Start next task:** Primary CTA opens the next unfinished task (today's first unfinished task, else next scheduled), or enters a calm `"All done for today"` state when complete.
  - **Move to tomorrow:** Unfinished tasks can be moved to tomorrow from Today's card or `DeckDetailModal` without breaking the streak, triggering the Undo toast.
  - **Make it lighter (deterministic preview):** Previews before/after today minutes, keeps 1 streak-critical task, shifts lower-priority tasks to tomorrow (never deleting tasks), and reports calmly if today is already light.
  - **Weekly hours slider (`src/components/ui/weekly-hours-slider.tsx`):** Accessible pill slider (`min: 2`, `max: 24`, whole-hour `1h` snap, ticks every `4h`) with `Light / Steady / Focused / Intense` bands and a restrained Aqua glow + particle burst at max (skipped under reduced-motion), shared between Onboarding Hours (synced with `[4, 8, 12, 16]` presets) and Profile Edit.
  - **Onboarding Step 5 (`focus-topic`):** Single uniform selection grid with solid fill active states and a fixed bottom action bar (`Back` / `Finish`).
- **Interaction model:**
  - Clicking a **non-top** card lifts and brings it to the top of the deck.
  - Clicking the **top** card opens the **Expandable Detail Window** with a smooth shared-element transition (`motion` `layoutId` / spring physics).
- **Expandable Detail Window:**
  - Contents: short objective, persisted interactive checklist (`estMinutes` + checkbox), **"What you will learn"**, estimated time, resources/links, **`Complete`** button (marks remaining items on that card done immediately, updating streak and progress), plus optional **`Show your work`** action for GitHub/note verification on Learn/Project.
  - Closes on `Escape` or backdrop outside click with reverse animation; focus is trapped inside while open and restored to the card on close.

### 4.3 Deterministic Streak System & Logo Easter Egg
- **Data source:** Store `completedDates: string[]` of local-timezone ISO dates (`YYYY-MM-DD`) in `CompassState` (`localStorage`), never a mutable counter.
- **Day completion rule:** A local date `D` counts as complete when **all tasks scheduled for `D` are done** (and at least 1 task was scheduled for `D`).
- **Empty days rule:** Days with `0` scheduled tasks are **neutral** (they neither add to the streak nor break an existing streak).
- **Derivation (`src/lib/streak.ts`):**
  - `currentStreak`: Count of consecutive completed scheduled days ending at `today` (or at the most recent scheduled day before `today` if `today` still has unfinished tasks and no earlier scheduled day was missed). Any scheduled day that passed completely without all its tasks completed resets `currentStreak` to `0`.
  - `bestStreak`: Maximum consecutive completed scheduled-day run across `completedDates` (accounting for neutral empty days).
- **Edge cases handled & unit-tested:** Local timezone formatting (no UTC off-by-one shifts), midnight rollover, un-ticking a task today removes `today` from `completedDates` and recalculates `currentStreak`/`bestStreak` deterministically, and neutral empty days.
- **Feedback:** Completing today's final scheduled task shows one calm inline confirmation banner/toast (no confetti).
- **Logo Easter Egg (`TopBar`):** Clicking the Skillo logo mark triggers a smooth 3D flip (`rotateY(180deg)` with `perspective` and `backface-visibility: hidden`), replacing the logo with only the large centered `currentStreak` integer (`0` when 0) in the exact same footprint. Flips back automatically after `~2.5s` or on another click. Under `prefers-reduced-motion`, uses a quick opacity crossfade. Undocumented in UI.

### 4.4 My Progress (`/progress`)
- **Config (`src/lib/progress-config.ts`):**
  ```ts
  export const PROGRESS_WEIGHTS = {
    learning: 0.35,
    projects: 0.30,
    internships: 0.20,
    hackathons: 0.15,
  } as const;
  ```
- **Calculations:**
  - **Learning:** `completed learning checklist items / total learning checklist items for current level`
  - **Projects:** `verified project milestones done / level milestone target` (`Level 1: 2`, `Level 2: 3`, `Level 3: 4`)
  - **Internships:** `applied or prepared internships / saved internships` (returns `0` when 0 saved, with clear prompt)
  - **Hackathons:** `applied or prepared hackathons / saved hackathons` (returns `0` when 0 saved)
  - **Overall:** Weighted average using `PROGRESS_WEIGHTS` (`0–100%`).
- **5-Minute Quiz & Quiz History (`src/components/PhonePracticeModal.tsx`, `src/lib/quiz-history.ts`, `src/components/QuizHistoryCard.tsx`):**
  - Smooth 220ms color/opacity crossfades (no shake or bounce), icon scale-in (`0.8 -> 1`), immediate post-answer option lock, reserved explanation height to prevent Next-button jump, and `scaleX` progress bar.
  - Completed attempts are saved in `localStorage` (`skillo_quiz_history_v1`, versioned schema `version: 1`, capped at 50 attempts) with date, level/topic, score, duration, and question review; My Progress displays a trend summary (best, average, attempts) and clickable attempt review modal.
- **Opportunities (`/opportunities`) 3D Carousel (`src/components/OpportunityCarousel.tsx`):**
  - Segmented `Hackathons | Internships` control above a 3D perspective carousel where the centre card shows only organisation, title, deadline label, and fit label; neighbours scale to ~0.85 and angle 15–18°. Supports Prev/Next, keyboard arrows, swipe/drag, neighbour click, mobile 1-card peek, Saved items row below, and full actions inside the shared `AppModal`.
- **Ask Skillo (`/ask-skillo`, `/ai-help` redirect):**
  - Sideways-expanding `+` menu (`Photo`, `Voice`, `Type`) with staggered 40ms transforms and `+` -> `×` rotation, photo thumbnail attachment sent to `/api/ai-help` (with graceful text fallback), browser SpeechRecognition voice input, and smart auto-scroll.

### 4.5 Opportunities (`/opportunities`)
- **Segmented control:** `Hackathons | Internships` using flat token styling (no borders).
- **Shared card layout:** Title, organisation/platform, deadline `Badge` (urgent <= 3d uses `--color-urgent-bg`), short details, fit indicator, `Apply / Open` link, and `Save` / status toggle (`Saved`, `Prepared`, `Applied` feeding My Progress). Clicking a card expands into the same Detail Window pattern.
- **Internship-specific actions (in card & detail window):**
  1. **"Add extra prep hours":** Previews adding a scheduled prep block to Today's / This week's plan, asks confirmation, applies, and offers **Undo**.
  2. **"Switch current learning to internship prep":** Previews re-prioritizing this week's learning roadmap toward the internship's required skills, asks confirmation, applies, and offers **Undo**.
- **Add Any Opportunity flow:** Paste text or upload a screenshot image -> calls `/api/opportunities/extract` (Gemini multimodal structured JSON) -> extracts Hackathon or Internship details (title, org, deadline, type, required skills, link, summary) -> saves to `localStorage` custom opportunities.

### 4.6 AI Help (`/ai-help`)
- **Layout:** Clean header (`AI Help` + compact `Reset` button), centered empty state greeting the student by name (e.g., `"Morning, Aarav!"`), rounded pinned composer (`+` attachment/context chip or quick prompt action + Send button), and flat soft preset chips (`no outline`) above/below the empty prompt:
  - *"What should I focus on today?"*
  - *"Explain this week's roadmap"*
  - *"Am I on track for my level?"*
  - *"Help me prep for my internship"*
- **Preset chip behavior:** Clicking a preset chip fetches a structured response (Short answer, Steps, What to do next) and expands into the shared Detail Window.
- **Threaded chat:** Typing in the composer enters a standard chat thread backed by `/api/ai-help` (server-side Gemini streaming via `ReadableStream`, never exposing `GEMINI_API_KEY`).
- **Context & Guardrails:** Prepends a live context summary of the student's `stream`, `level`, `currentWeek` roadmap, today's/week's tasks, `My Progress` metrics, and `savedOpportunities` to every request. Answers **only** study, roadmap, project, career-prep, and Skillo-related questions; politely redirects off-topic queries in one sentence.
- **Scroll & stability:** Streams tokens cleanly; auto-scrolls to bottom **only** when the user is already near the bottom (`scrollHeight - scrollTop - clientHeight < 80px`); never yanks scroll while reading history; composer stays pinned; zero layout jump.

---

## 5. Phased Delivery Plan

1. **Phase 1:** Tokens, coolors theme, `components.json`, shared `Badge` & `Indicator`, remove outlines/translucent tints, multi-route shell (`/`, `/progress`, `/opportunities`, `/ai-help`).
2. **Phase 2:** Landing page redesign with 2–3 calm 60fps looping elements (`prefers-reduced-motion`).
3. **Phase 3:** Fan Deck integration (`src/components/ui/fan-deck-card.tsx`) + `motion` shared-element Detail Window + daily task scheduling.
4. **Phase 4:** Deterministic streak logic (`src/lib/streak.ts` + Vitest tests) + calm completion feedback + 3D Logo Easter Egg.
5. **Phase 5:** My Progress rebuild (`Overall` + 4 VO2-Max cards + `Streak` card + `Profile` + `What you shipped`).
6. **Phase 6:** Opportunities page (`Hackathons | Internships` segmented control, `data/internships-cache.json`, `/api/opportunities/extract`, prep-hours & switch-learning actions with preview/confirm/undo).
7. **Phase 7:** AI Help page (`/ai-help` + `/api/ai-help` streaming route, preset chips -> Detail Window, smart scroll).
8. **Phase 8:** Final pass — animation consistency, WCAG AA contrast audit, keyboard & reduced-motion audit, desktop & mobile visual verification, `docs/SPEC.md` final sync.

## 6. Definition of Done

- Consistent flat-surface token aesthetic across every route; zero outlines or translucent tint boxes on cards/chips/badges.
- Zero console errors and zero layout shifts in animations.
- Unit tests passing for streak edge cases, progress calculations, and existing suites (`npm test`, `npm run typecheck`, `npm run build`).
- Desktop (`1440px`) and mobile (`390px`) verified in a real browser after every phase.
