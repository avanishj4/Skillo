# Skillo — Installed Skills & Plugins

Inventory of skills and plugins available in this workspace environment (read their `SKILL.md` before invoking).

---

## 1. Workspace-Local Cache
- **`.impeccable/hook.cache.json`** — Workspace cache created by the `impeccable` UI/UX skill hooks.

---

## 2. Installed Plugins (`~/.gemini/config/plugins/`)
- **`superpowers`** — Workflow discipline: `brainstorming`, `writing-plans`, `executing-plans`, `subagent-driven-development`, `dispatching-parallel-agents`, `test-driven-development`, `systematic-debugging`, `requesting-code-review`, `receiving-code-review`, `verification-before-completion`, `using-git-worktrees`, `finishing-a-development-branch`, `writing-skills`, `diagnosing-superpowers`.
  - *When to use:* Before any new feature/creative work (`brainstorming`), bug investigation (`systematic-debugging`), planning (`writing-plans`), or claiming work is done (`verification-before-completion`).
- **`mobbin`** — `best-practices`, `search`, `redesign-screen`, `plain-writing` (plus `mobbin_mobbin` MCP tools).
  - *When to use:* When looking up real-app UI patterns or redesigning a screen from real-world references. Read `best-practices` first.
- **`firebase`** — Firebase CLI, Auth, Firestore, Hosting, App Hosting, Data Connect, Crashlytics, Remote Config, Security Rules.
  - *When to use:* Only if adding Firebase services in the future (not currently used by Skillo).
- **`google-antigravity-sdk`** — Building/debugging Antigravity agents.
  - *When to use:* Agent SDK automation tasks outside Skillo app code.
- **`claude-engineering-skills`** — Mechanical/fluid/CFD/math engineering skills.
  - *When to use:* Engineering simulation tasks (not used for Skillo).

---

## 3. Installed Skills (`~/.agents/skills/` & `~/.gemini/config/skills/`)

### UI, Design System & Frontend Polish
- **`impeccable`** (`~/.gemini/config/skills/impeccable/`) — Full UI/UX critique, audit, polish, accessibility, and design system work. *Use for broad UI audits or design-system updates.*
- **`frontend-design`** (`~/.agents/skills/frontend-design/`) — Intentional visual direction and typography for new UI. *Use when building new screens/components.*
- **`ui-ux-pro-max`** (`~/.agents/skills/ui-ux-pro-max/`) — Searchable UX guidelines, palettes, typography, and stack-specific UI checks. *Use for UX/accessibility/layout reviews.*
- **`ui-styling`** (`~/.agents/skills/ui-styling/`) — shadcn/ui + Tailwind CSS styling patterns. *Use when building or styling `src/components/ui/*`.*
- **`design-system`** (`~/.agents/skills/design-system/`) — Token architecture (primitive -> semantic -> component). *Use when modifying CSS variables or token scales.*
- **`emil-design-eng`** (`~/.agents/skills/emil-design-eng/`) — Micro-interaction polish (press/hover states, popover origin, tooltip timing). *Use for component interaction polish.*
- **`apple-design`** (`~/.agents/skills/apple-design/`) — Gesture-driven UI, springs, sheet interactions, reduced-motion. *Use for modal/sheet/gesture polish.*
- **`mobile-native`** (`~/.agents/skills/mobile-native/`) — Mobile web fixes (100vh, tap highlights, sticky hover, notch/safe-area). *Use when reviewing mobile viewports.*
- **`break-ui`** (`~/.agents/skills/break-ui/`) — Stress-test components with worst-case data (long names, empty states, non-Latin text). *Use when hardening cards/lists.*
- **`design-taste-frontend`**, **`design`**, **`brand`**, **`banner-design`**, **`slides`**, **`astryx`**, **`ask-sonner`**, **`pick-ui-library`**, **`prototype`**, **`ask-emil`**, **`learn-taste`** — Specialized design/presentation/library skills; use only if a task specifically matches.

### Animation & Motion
- **`animate`** (`~/.agents/skills/animate/`) — Build animations from scratch (curve, duration, interruption, exit). *Use when adding new transitions.*
- **`choreograph`** (`~/.agents/skills/choreograph/`) — Coordinate multi-element staggers and sequences (e.g., `RoadmapModal` entrance). *Use for multi-part motion.*
- **`gestures`** (`~/.agents/skills/gestures/`) — 1:1 drag/swipe/sheet interactions (`AppModal` mobile drag-to-dismiss, `OpportunityCarousel`). *Use for touch/drag gestures.*
- **`animation-performance`** (`~/.agents/skills/animation-performance/`) — Keep animations on composite-only `transform`/`opacity`. *Use when debugging jank.*
- **`find-animation-opportunities`**, **`improve-animations`**, **`review-animations`**, **`remove-animations`**, **`animation-vocabulary`**, **`animate-expo`** — Motion auditing/naming/Expo-specific skills; use when reviewing or trimming motion.

### Writing, Review & Other
- **`humanizer`** (`~/.agents/skills/humanizer/` & `~/.gemini/config/skills/humanizer/`) — Remove AI writing tells from prose. *Use when reviewing user-facing copy.*
- **`grilling`** / **`grill-me`** (`~/.agents/skills/` & `~/.gemini/config/skills/`) — Stress-test a plan or design decision via Q&A. *Use before major architectural changes.*
- **`write-swift`** (`~/.agents/skills/write-swift/`) — Modern Swift development (not used for Skillo).
