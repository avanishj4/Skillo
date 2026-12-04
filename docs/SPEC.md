# Skillo (CareerOS) — v4 Product & Design Specification

**Product:** Skillo (AI Career & Learning Roadmap Companion)  
**Stack:** Next.js 15 (App Router, TypeScript), Tailwind CSS v4, shadcn structure (`components.json` -> `src/components/ui`), `motion`, `lucide-react` (sparingly), `@google/genai` (server route handlers only), Vitest  
**Persistence:** Client-side `localStorage` (`CompassState`, `Roadmap`, `PortfolioMetadata`) + `IndexedDB` (`skillo_portfolio_files_v1` for attached PDF/DOCX/PNG blobs) + curated static datasets (`data/hackathons-cache.json`, `data/internships-cache.json`)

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

## 5. Phased Delivery Plan (v3.1 Foundation)

1. **Phase 1:** Tokens, coolors theme, `components.json`, shared `Badge` & `Indicator`, remove outlines/translucent tints, multi-route shell (`/`, `/progress`, `/opportunities`, `/ai-help`).
2. **Phase 2:** Landing page redesign with 2–3 calm 60fps looping elements (`prefers-reduced-motion`).
3. **Phase 3:** Fan Deck integration (`src/components/ui/fan-deck-card.tsx`) + `motion` shared-element Detail Window + daily task scheduling.
4. **Phase 4:** Deterministic streak logic (`src/lib/streak.ts` + Vitest tests) + calm completion feedback + 3D Logo Easter Egg.
5. **Phase 5:** My Progress rebuild (`Overall` + 4 VO2-Max cards + `Streak` card + `Profile` + `What you shipped`).
6. **Phase 6:** Opportunities page (`Hackathons | Internships` segmented control, `data/internships-cache.json`, `/api/opportunities/extract`, prep-hours & switch-learning actions with preview/confirm/undo).
7. **Phase 7:** AI Help page (`/ai-help` + `/api/ai-help` streaming route, preset chips -> Detail Window, smart scroll).
8. **Phase 8:** Final pass — animation consistency, WCAG AA contrast audit, keyboard & reduced-motion audit, desktop & mobile visual verification, `docs/SPEC.md` final sync.

---

## 6. v4 Architecture & Final Design Decisions

### 6.1 Onboarding: Multi-Select Goals, Tracks & Commitment Duration
- **Step sequence:** `Name -> Stream -> Goal -> Topics (multi-select + Projects/Hackathons tracks) -> Duration (months) -> Weekly hours -> Skill check -> Result ("Build your roadmap")`.
- **Topics step (`FocusTopicSelector`):**
  - Supports multi-select chips (one or more topics, e.g., `DSA` + `C++`, plus `Projects` and `Hackathons` as optional tracks inside the total time budget).
  - Students can remove any selected chip and add custom topics (normalized, deduplicated, accessible chip removal buttons).
  - Backwards-compatible `focusTopic` string remains synced (`topics.join(", ")`) for legacy selectors/prompts.
- **Duration step (`DurationSlider`, reusing the `WeeklyHoursSlider` pill slider pattern):**
  - Stops at `1, 3, 6, 9, 12` months with quick presets (`3`, `6`, `12` months).
  - Live one-line summary caption under the slider (e.g., `"6 months, 8 hrs/week, about 190 hours in total"`), using `4 weeks/month` and nearest-5 rounding (`Math.round((months * 4 * weeklyHours) / 5) * 5`).
  - Helper captions (`<= 12 words`) under key controls linked via `aria-describedby`.
- **"Build your roadmap" completion:** Replaces `"Build my week"`, shows a brief generation state, persists the generated `Roadmap`, transitions to Home (`/`), and opens the **Roadmap popup** automatically on first arrival.

### 6.2 Plan Engine: Top-Down `Roadmap -> Months -> Weeks -> Days -> Tasks`
- **Data Model (`src/lib/types.ts`, `src/lib/roadmap.ts`):**
  - `Roadmap`: `id`, `topics: string[]`, `includeProjects: boolean`, `includeHackathons: boolean`, `durationMonths: 1 | 3 | 6 | 9 | 12`, `weeklyHours: number`, `totalHoursEstimate: number`, `level: SkillLevel`, `currentMonthIndex`, `currentWeekIndex`, `currentDayIndex`, `adaptationSignals: { lighterReasons: Array<{ reason: LighterReason; detail?: string; date: string }>; tooHardCountInWeek: number }`, `months: RoadmapMonth[]`, `completed: boolean`.
  - `RoadmapMonth`: `id`, `monthNumber`, `title`, `theme`, `goal`, `weeks: RoadmapWeek[]`.
  - `RoadmapWeek`: `id`, `weekNumber` (global `1..N`), `weekInMonth` (`1..4`), `goal`, `milestone`, `focusTopic`, `difficultyAdjustment?: "normal" | "easier"`, `daysGenerated: boolean`, `days: RoadmapDay[]` (5 study days per week, `Day 1..Day 5`, sized to `weeklyHours / 5`).
  - `RoadmapDay`: `id`, `dayNumber` (`1..5`), `theme`, `tasks: RoadmapTask[]`.
  - `RoadmapTask`: `id`, `text`, `section: "skill" | "project" | "hackathon"`, `estMinutes: number`, `done: boolean`, `difficulty: "easy" | "medium" | "hard"`, `optional: boolean`, `easierVariant?: { text: string; estMinutes: number }`.
- **Lazy Day Generation:**
  - Onboarding generates all Months (`1..durationMonths`) and Weeks (`4` per month, interleaving selected topics and placing project/hackathon weeks where they fit) plus Week 1's `days[]`.
  - Future weeks keep `daysGenerated: false` (`days: []`) until the week begins or is opened in the Roadmap popup; lazy generation runs deterministically in `<20ms` (with optional Gemini enrichment) so the UI never blocks and shows a lightweight skeleton if async enrichment is pending.
- **Non-Destructive Migration & Edit Path:**
  - Existing `localStorage` sprints (and Aarav's sample plan) auto-migrate non-destructively into a `Roadmap` wrapper preserving completed items, logs, streaks, and opportunities.
  - Editing topics, duration, or weekly hours (from Profile/Roadmap settings) preserves all completed months, weeks, and days, and regenerates only remaining incomplete weeks from the active position forward.
- **Sync with Active `WeeklySprint`:**
  - The active `RoadmapWeek` + `RoadmapDay` projects into `sprint` so `Ask Skillo`, `Show your work` verification, `My Progress`, and `Streak` share one source of truth.

### 6.3 Home: Today's Tasks & "Start Day N+1"
- **Decoupled Plan Day vs. Calendar Streak:**
  - Home's `Today's tasks` card displays the tasks of `roadmap.currentDay` (e.g. `Day 1 of 5`), while completing all tasks of the active day still credits the student's local calendar date (`YYYY-MM-DD`) in `completedDates` so streaks stay accurate.
  - `"Move to tomorrow"` moves an unfinished task from `currentDay` into `Day N+1` (or the next week's Day 1, lazy-generating it if needed) with the 4s Undo toast.
- **Day Completion & Transition:**
  - When all tasks for the active day are done, `Today's tasks` (and the right-hand `Next action` panel + `DeckDetailModal`) transitions to a calm completed state with a primary button `"Start Day 2"` (dynamically `Day N+1`).
  - Clicking `"Start Day N+1"` animates old tasks out and new day tasks in (`transform` + `opacity` only, `aria-live="polite"` announcement), updates progress indicators, and handles boundary transitions seamlessly:
    - End of week (`Day 5 -> Week W+1 Day 1`), showing a lightweight skeleton only if async generation is loading.
    - End of month (`Week 4 -> Month M+1 Week 1`).
    - End of final week: calm `"Roadmap complete"` celebration state (never an empty card) with actions to review Portfolio or start a new goal.

### 6.4 Roadmap Popup (`src/components/RoadmapModal.tsx`)
- **Trigger & Shell:** Lazy-loaded via `next/dynamic`; opened automatically after `"Build your roadmap"`, and reachable anytime via a `"Roadmap"` button on Home and in My Progress.
- **Responsive Modal/Sheet:** Extends `AppModal` (`size="xl"`, `fullScreenMobile`) — centered modal on desktop, full-screen sheet on mobile, with focus trap, Escape/close dismissal, and focus restoration to the opening trigger.
- **Zigzag Pinned-Card Visual Design (Skillo Light Palette):**
  - Months render as numbered tilted cards (`01`, `02`, `03`...) with a top pin dot/clasp, alternating left and right down the modal, connected by thin dashed SVG connector lines (`--color-slate`).
  - States: **completed** (`bg-deep-green-soft`), **current** (`bg-periwinkle` with subtle indicator/pulse respectful of `prefers-reduced-motion`), **upcoming** (`bg-slate-soft`). Auto-scrolls current month/week into view on open.
  - Entrance staggers cards/pins/connectors (`30–60ms` steps, `transform` + `opacity` only).
  - Clicking a Month expands it smoothly in place to show its Weeks (`Week 1..4`) with one-line goals; clicking a Week reveals its milestone and daily-task themes (full interactive tasks stay on Home).
  - Includes a compact `"Edit roadmap"` action linking directly to the topic/duration/hours editor.

### 6.5 "Make It Lighter": Two Options & Plan Adaptation
- **Chooser Modal (`AppModal`):**
  - **Option A — Automatic:** Preserves existing v3.1 deterministic reduction (keeps 1 streak-critical task, shortens durations, moves others to the next day).
  - **Option B — Let me choose:** Compact two-part selector:
    1. **Reason (single-select):** `Short on time today` / `Feeling tired` / `Task is too hard` / `Exams or deadlines` / `Other` (optional short input).
    2. **What to change (multi-select):** `Reduce number of tasks` / `Shorten task durations` / `Swap hard tasks for easier ones` / `Move some tasks to tomorrow` / `Skip optional tasks only`.
  - **Live Preview Line:** Updates instantaneously (e.g., `"5 tasks, 140 min to 3 tasks, 75 min"`) before confirming.
  - Both options end in the same 4s Undo `ToastBanner`.
  - **Adaptation:** Chosen reasons persist in `roadmap.adaptationSignals`. Receiving `2+` `"Task is too hard"` selections in a week automatically lowers the next generated week's task difficulty and adds a calm note.

### 6.6 Portfolio (`My Progress -> Portfolio` Tab & Opportunities Picker)
- **Navigation Fit:** `My Progress` (`/progress`) adds an `"Overview | Portfolio"` segmented tab bar (matching `Opportunities`), keeping `TopBar` and `BottomNav` at 4 top-level routes. Lazy-loaded via `next/dynamic`.
- **Two Portfolio Tabs:** `Projects` and `Hackathons`.
- **Card Fields (Progressive Disclosure):**
  - Default form shows `<= 3` primary fields (`Title`, `One-line summary`, `Status` or `Name`, `Date`, `Role/result`); remaining fields (`GitHub repo link`, `Tech tags`, `Date` / `Project built`, and `Attached documents`) sit cleanly under a `"More details"` toggle.
  - Validates GitHub URLs (`https://github.com/<owner>/<repo>`), restricts attachments to `PDF`, `DOCX`, `PNG` (`<= 2 MB` per file), and shows inline friendly errors (`role="alert"`).
  - Binary files persist in `IndexedDB` (`skillo_portfolio_files_v1`), metadata in `localStorage` (`skillo_portfolio_v1`), with one-click download/preview and clean deletion.
- **Auto-Add from Home:** When a project recommended on Home is verified/completed, Skillo offers a one-tap `"Add to portfolio"` banner/action with title and summary prefilled (only asking for repo link/files).
- **Use from Portfolio in Opportunities:** Inside Opportunity detail modals (hackathon or internship), a `"Use from portfolio"` picker lets students select a project/hackathon entry and copy the repo link or download attached files in one tap.

### 6.7 v4.1 QA Root-Cause Fixes
- **Single Source of Truth for Ask Skillo (`src/lib/selectors.ts`, `src/app/api/ai-help/route.ts`):**
  - `selectStudentAiContext` reads `todayTasks` directly from `roadmap.currentDay` (the exact list displayed on Home), falling back to `selectTodaySummary` only when no `roadmap` exists.
  - `projectActiveSprint` preserves `scheduledDate` alignment for the active day's tasks so `sprint` and `roadmap` never diverge.
  - `/api/ai-help` instructs the model to refer only to tasks in the provided `todayTasks` list and validates the complete response against `todayTasks` server-side before returning (falling back to the checklist-grounded reply if any unmatched task title is named).
- **Opportunity Carousel Spacing & Readability (`src/components/OpportunityCarousel.tsx`):**
  - Displays 3 well-spaced cards (`-1, 0, +1`) on desktop (`1280px`, `1366px`, `1440px`, `1920px`) with widened horizontal offset (`±340px`), dimmed yet WCAG AA legible neighbors, max 2-line ellipsis titles, full-title accessible `aria-label` + hover/focus tooltip, arrow-key navigation, and simple fade under `prefers-reduced-motion`.
- **Verbatim Student Goal Persistence (`src/lib/types.ts`, `DiagnosticIntake.tsx`, `ProfileCard.tsx`, `RoadmapModal.tsx`, `MissionControl.tsx`):**
  - Stores the student's exact chosen `goal` verbatim as one canonical field across `StudentProfile`, `Roadmap`, Home, Roadmap popup, My Progress, and Ask Skillo context.
  - Keeps derived stream/track labels (`streamLabel`, e.g., `"AI & Data"`) separate from `goal` and never overwrites `goal` with a derived stream label.
  - Editing `goal` in My Progress updates `profile.goal` and `roadmap.goal` everywhere and adapts remaining roadmap weeks.
- **Unique Specific Daily Themes (`src/lib/roadmap.ts`):**
  - Every topic (including AI/ML, Machine Learning, DSA, C++, Python, React/Web, SQL, Security, and custom topics) generates 5 distinct, specific daily themes per week.
  - Enforces a consecutive-day theme validator so no two consecutive days in a week share the same theme, regenerating any duplicate automatically.
  - Roadmap popup keeps daily themes collapsed under each week until the student opens that week.

---

## 7. Definition of Done

- Consistent flat-surface token aesthetic across every route; zero outlines or translucent tint boxes on cards/chips/badges; zero emojis or decorative icons.
- Full keyboard accessibility (`Tab`, arrow keys on sliders/tabs, focus trap + restoration in modals), `aria-describedby` helper captions, `aria-live="polite"` announcements, `prefers-reduced-motion` support, and WCAG AA contrast (`>= 4.5:1`).
- Type-check (`npm run typecheck`), lint (`npm run lint` with strict `jsx-a11y`), unit/integration tests (`npm test`), and production build (`npm run build`) via `npm run check`, plus end-to-end verification of the full v4 flow.
