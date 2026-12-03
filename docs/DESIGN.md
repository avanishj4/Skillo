# Skillo — Design System & Product Specification

> **Tagline:** *"Your weekly career mission, proven by what you ship."*  
> **Product Name:** **Skillo** (replaces `CompassOS` everywhere in UI, metadata, storage keys, and copy).  
> **Target Audience:** First-year CSE/AI students in India, often first-time users of career tools, primarily on mobile phones (360px–430px viewports).  
> **Core UX Bar:** Every screen must be understandable in **5 seconds** with **zero explanation**.

---

## 1. Visual Direction & Design Philosophy

- **Tone:** Friendly, calm, and confident — like a helpful senior who gives you one clear thing to do this week instead of overwhelming you with a 4-year roadmap.
- **Theme:** Light theme only. High-clarity paper surfaces with generous whitespace.
- **Color Strategy:** **One accent color** + **one neutral scale**. Semantic colors (green, amber, red) are strictly reserved for verification status, plan-change tags, and error/warning feedback — never used as decorative brand accents.
- **Mobile-First Restraint:** Built for one-handed phone use first, scaling cleanly to tablet and desktop (`max-w-xl` centered app shell for focused reading and thumb-friendly reach).

---

## 2. Color Tokens (WCAG AA Verified)

All foreground/background pairs meet or exceed **4.5:1** contrast for normal text and **3:1** for large text and UI borders.

### Neutral Scale (Crisp Editorial White + Near-Black Ink)

| Token | Hex | Role | Contrast Check |
| :--- | :--- | :--- | :--- |
| `--color-bg-canvas` | `#FFFFFF` | App background canvas | — |
| `--color-bg-surface` | `#FFFFFF` | Primary card & sheet surface | — |
| `--color-bg-subtle` | `#F4F4F5` | Inactive filter chips, subtle rows, input backgrounds | — |
| `--color-border` | `#E5E5E5` | Card borders, hairline dividers | — |
| `--color-border-strong` | `#A3A3A3` | Focused inputs, active outlines | `>= 3:1` on `#FFFFFF` |
| `--color-backdrop` | `rgba(26, 26, 26, 0.45)` | Modal & sheet overlay | — |
| `--color-text-primary` | `#1A1A1A` | Headings, card titles, active filter pills | `17.4:1` on `#FFFFFF` |
| `--color-text-secondary` | `#404040` | Body copy, descriptions | `10.4:1` on `#FFFFFF` |
| `--color-text-muted` | `#666666` | Captions, metadata, timestamps | `5.7:1` on `#FFFFFF` |

### Primary Brand Accent (Editorial Indigo)

| Token | Hex | Role | Contrast Check |
| :--- | :--- | :--- | :--- |
| `--color-primary` | `#4338CA` | Primary CTA button, active underline, links | `7.1:1` with `#FFFFFF` text |
| `--color-primary-hover` | `#3730A3` | Hover/pressed state for primary CTA | `8.8:1` with `#FFFFFF` text |
| `--color-primary-bright` | `#4F46E5` | Brand mark, active radio dot, `+` action circles | — |
| `--color-primary-soft` | `#EEF2FF` | Selected option card tint, soft highlight | — |
| `--color-primary-soft-ink` | `#312E81` | Text on `--color-primary-soft` | `10.1:1` on `#EEF2FF` |
| `--gradient-progress` | `#4F46E5 → #4338CA` | Progress bar fills and skill bars | — |
| `--color-achievement` | `#F59E0B` | Achievement dot/icon highlight only (never for text) | — |

### Semantic Status Colors (Feedback Only)

| State | Background | Border | Ink |
| :--- | :--- | :--- | :--- |
| **Verified / Success (`#16A34A`)** | `#DCFCE7` | `#86EFAC` | `#166534` (`6.7:1`) |
| **Made lighter / Warning** | `#FEF3C7` | `#FCD34D` | `#92400E` (`6.9:1`) |
| **Error / Needs work** | `#FEE2E2` | `#FCA5A5` | `#991B1B` (`7.3:1`) |
| **Swapped / Info** | `#FFF3EB` | `#FDBA74` | `#B84200` (`5.6:1`) |

---

## 3. Typography (`next/font/google`)

Load **one modern sans-serif pair** via `next/font/google` in `src/app/layout.tsx` (removing external `<link>` tags so fonts are self-hosted at build time and **never fall back to a serif**).

- **Display / Headings:** `Plus Jakarta Sans` (`weights: ["600", "700"]`, variable: `--font-display`)
- **Body / UI:** `Inter` (`weights: ["400", "500", "600"]`, variable: `--font-sans`)
- **Fallback Stack:** `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` (explicitly sans-serif only).

### Tinted Card Tokens

| Card Type | Background | Border | Title Ink | Body Ink | Chip Bg / Ink |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Learn** | `#EEF2FF` | `#C7D2FE` | `#1E1B4B` (`14.8:1`) | `#3730A3` (`8.2:1`) | `#E0E7FF` / `#312E81` |
| **Project** | `#F5F3FF` | `#DDD6FE` | `#2E1065` (`14.4:1`) | `#5B21B6` (`7.3:1`) | `#EDE9FE` / `#4C1D95` |
| **Hackathon** | `#FFFBEB` | `#FDE68A` | `#451A03` (`15.6:1`) | `#78350F` (`8.5:1`) | `#FEF3C7` / `#78350F` |
| **Hackathon (Pinned)** | `#FEF3C7` | `#F59E0B` | `#451A03` | `#78350F` | `#FEF3C7` / `#78350F` |
| **Urgent Deadline (`<= 3d`)** | `#FEE2E2` | `#FCA5A5` | `#991B1B` (`7.3:1`) | `#991B1B` | `#FEE2E2` / `#991B1B` |

### Motion System Tokens

| Token | Value | Purpose |
| :--- | :--- | :--- |
| `--duration-fast` | `120ms` | Button press (`scale(0.97)`), checkbox tick, focus ring |
| `--duration-base` | `220ms` | Step/tab cross-fade, modal/sheet entrance, progress `scaleX` |
| `--duration-slow` | `320ms` | Maximum ceiling for any UI transition |
| `--ease-enter` | `cubic-bezier(0.22, 1, 0.36, 1)` | Entrances, accordion open (`240ms`, inner fade `+60ms`) |
| `--ease-exit` | `cubic-bezier(0.4, 0, 1, 1)` | Exits, accordion close (`180ms`) |

### Fluid Type Scale (`17px` Base, `13px` Tiny Label Floor)

| Role | Size | Line Height | Weight |
| :--- | :--- | :--- | :--- |
| **Display Headline (`--text-display`)** | `clamp(2.5rem, 3vw + 1.5rem, 3.5rem)` (`40px–56px`) | `1.08` | `700` |
| **Page Title (`h1` / `--text-h1`)** | `clamp(2rem, 1.2vw + 1.5rem, 2.5rem)` (`32px–40px`) | `1.15` | `700` |
| **Card / Section Title (`h2` / `--text-h2`)** | `clamp(1.375rem, 0.4vw + 1.2rem, 1.5rem)` (`22px–24px`) | `1.25` | `700` |
| **Body Copy (`--text-body`)** | `17px` (`1.0625rem`) | `1.55` | `400` |
| **Button / Nav Label** | `17px` primary CTA / `15px` desktop nav / `14px` chips | `1.25` | `600` |
| **Tiny Section Label (`--text-label`)** | `13px` (`0.8125rem`) uppercase / `14px` secondary | `1.4` | `600` |

---

## 4. Layout & Interaction Rules (Desktop-First + Mobile)

1. **8px Spacing Scale & Radius Scale:** Use multiples of `8px` (`8px`, `16px`, `24px`, `32px`, `48px`, `64px`) and one radius scale: `12px` (`rounded-xl`) for buttons/inputs and `16px` (`rounded-2xl`) for cards/dialogs.
2. **Desktop-First Shell (`1024px+`):**
   - Centered `max-w-[1120px]` container with `24px–32px` gutters (`gap-6 lg:gap-8`) and `12-column` grid (`lg:grid-cols-12`).
   - Top bar (`64px` height): brand on left, 3 text tabs (`This week`, `My progress`, `Opportunities`) with `transform`-animated active underline, right action menu. Bottom nav is mobile-only (`lg:hidden`).
   - **This week:** 8-col left task cards (with inline detail expansion) + 4-col sticky right summary (week progress, next action, `Make it lighter`).
   - **My progress:** 4-col sticky profile card + 8-col readiness, skill bars, and shipped timeline.
   - **Opportunities:** quiet filter row + top-right sort controls, 2-column card grid on desktop.
   - **Onboarding & Skill Check:** single centered column (`max-w-[640px]`), one question per screen, keyboard arrow navigation.
   - **Landing:** left-aligned display headline, one primary button, one text link.
3. **44px Minimum Tap Targets & Keyboard Support:** Every interactive control has `min-h-[44px]`, visible `:focus-visible` ring, `Escape` closes dialogs/menus, and `prefers-reduced-motion` is respected.

---

## 5. Plain-Language Copy Map

Replace all internal/technical jargon across UI labels, headings, badges, and buttons:

| Old / Jargon Term | New Plain-Language Copy | Where Used |
| :--- | :--- | :--- |
| `CompassOS` | **Skillo** | Brand name, page title, metadata, storage |
| `Mission Control` | **This week** | Home tab, bottom nav, page header |
| `Skill Radar` | **Your skills** | Progress tab chart & section title |
| `Re-Plan` | **Change my plan** | Button, sheet title, action label |
| `Proof Verifier` | **Show your work** | Verification sheet/modal title & CTA |
| `Scoped Down` / `SCOPED_DOWN` | **Made lighter** | Plan diff badge |
| `Sprint` / `Skill Sprint` | **Learn** | Weekly learning task label |
| `Diagnostic` | **Quick check-in** | Onboarding flow |
| `Verified Journey Timeline` | **What you shipped** | Progress tab history list |
| `Hackathon Scout` | **Hackathons** | Bottom nav tab & screen title |
| `Readiness %` | **Match** (e.g., `78% match`) | Hackathon card badge |
| `Live AI` / `Fallback` | **Smart plan** / **Backup plan** | Subtle status pill |
| `KEPT` / `SWAPPED` / `UPDATED` / `ADDED` / `DROPPED` | **Kept** / **Swapped** / **Updated** / **Added** / **Removed** | Plan diff badges |

---

## 6. Screen List, User Flow & Navigation

### Overall Flow

```text
[ Landing ] ──("Start")──> [ Onboarding (1 question/screen) ] ──> [ Main App (3-Tab Bottom Nav) ]
     │                                                                    ▲
     └──────────────────("Try demo student")──────────────────────────────┘
```

### Feature-to-Screen Map (Single Place Per Feature)

Every feature lives in **exactly one** screen so students never hunt across tabs or see duplicate widgets:

| Screen | Owns | Does Not Duplicate |
| :--- | :--- | :--- |
| **Landing** | Brand headline, tagline, **Start**, **Try demo student** | No feature grids, no previews |
| **Onboarding** | Name → Stream → Goal & hours → Adaptive skill check (`Level 1–3`) → Result | No checklists, no hackathons |
| **This week** | Week progress (`Week N · X of 3 done`), **Learn / Project / Hackathon** cards + checklists, **Busy this week? Make it lighter**, **What changed** + WhatsApp share, **Show your work** modal | No profile editor, no skill bars, no shipped list |
| **My progress** | **Profile card** (edit name, stream, hours, goal, retake skill check), **Readiness ring** + **Weeks** strip, **Your skills** bars, **What you shipped** timeline (newest first) | No weekly checklists, no hackathon browser |
| **Hackathons** | Curated hackathon list, **Best match / Closing soon** sort, **All / Beginner / AI & Data** filters, deadline chips, **Pinned** state | No weekly mission checklists, no skill bars |

### Screen 1: Landing (`/`, when not onboarded)
- **Visible items (3 max):**
  1. Minimal top brand bar: **Skillo** logo + name.
  2. One clear headline (`"Know what to build this week."`) + tagline (`"Your weekly career mission, proven by what you ship."`).
  3. One primary **"Start"** button (`min-h-[48px]`, full-width on mobile) + one small **"Try demo student"** text link (`min-h-[44px]`) directly beneath it.
- **Removed:** Feature grids, multi-card previews, technical badges, secondary CTAs.

### Screen 2: Onboarding (v2 — 1 Question Per Screen)
- **Chrome:** Top progress bar + `Back` button (`44px` tap target).
- **Screens:**
  1. **Name:** *"What should we call you?"* (1 text input + primary **"Continue"** button).
  2. **Stream:** *"What are you most into right now?"* (5 big tap cards: `AI & Data` (`"ai-data"`), `Web & App Dev` (`"web-app"`), `Cybersecurity` (`"cybersecurity"`), `Core Engineering` (`"core-engineering"`), `Not sure yet` (`"not-sure"`)).
  3. **Goal & Weekly Hours:** *"What's your goal and how much time do you have?"* (short goal input/presets + 4 hour chips: `4 hrs`, `8 hrs`, `12 hrs`, `16+ hrs`).
  4. **Adaptive Skill Check (3–5 Questions, 1 per screen):**
     - Static question bank per `stream` and `level` (`1–3`), randomly selected without repeats.
     - Displays a **Level badge** (`Level 1`, `Level 2`, or `Level 3`) on every question.
     - Adapts difficulty up on correct answers and down on incorrect answers to calibrate `level` (`1–3`) and `skillCheckResults`, then calls `diagnoseAndPlan` once.

### Main App Navigation (Animated 3-Item Bottom Nav)
Fixed bottom navigation bar on mobile (and centered `720px` dock on desktop), `min-h-[64px]`, 3 items with icon + `14px` label, `>= 44px` tap height, and a **sliding active indicator pill** (`transform: translateX(...)` over `200ms cubic-bezier(0.23, 1, 0.32, 1)`, respecting `prefers-reduced-motion`):
1. **This week** (Calendar icon)
2. **My progress** (TrendingUp icon)
3. **Hackathons** (Trophy icon)

### Screen 3: `This week` (Home Tab)
- **Layout:** Single-column `720px` on mobile/tablet; two-column at `>= 1024px` (`1040px`: mission left, live progress right).
- **Cards:** Only **Learn** starts expanded; **Project** and **Hackathon** start collapsed and expand on tap.
- **Structured Plan Item Fields:** Each of Learn, Project, and Hackathon displays `whyForYou` (plain one-liner), `estHours`, `objectives[]`, interactive `checklist[{ id, text, done }]` (saved to `localStorage`, **never** counts as proof), `resources[]`, and `doneWhen`.
- **Actions:** Only one primary button visible at a time (**"Submit what you learned"** on Learn, **"Submit your repo"** on Project, or **"Start Week N+1"** once verified).
- **Re-plan:** Friendly **"Busy this week? Make it lighter"** button opens **Change my plan** and renders a staggered **"What changed"** summary with **"Share on WhatsApp"**.

### Screen 3a: `Show your work` (Sheet / Focused View from `This week`)
- Mode toggle: **GitHub link** (default) or **Paste code / explain**.
- Single input field + **ONE primary button**: **"Check my work"**.
- Clear result card:
  - **Verified:** Green confirmation, skill boost summary, and **"Start Week 2"** primary button.
  - **Needs work:** Specific, friendly 1-sentence fix + **"Try again"** button (input preserved).

### Screen 3b: `Change my plan` (Sheet / Focused View from `This week`)
- 3 quick-tap situation buttons (*"Exams next week (4 hrs)"*, *"Too hard, make it simpler"*, *"Want a team hackathon"*) + optional short text box.
- **ONE primary button**: **"Update my plan"**.
- Shows updated plan with plain-language diff badges (**Made lighter**, **Swapped**, **Kept**, **Updated**, **Removed**) and a 1-line reason for each.

### Screen 4: `My progress` (Tab 2 — v2)
- **4 Core Blocks (all `16px` rounded cards):**
  1. **Editable Profile Card:** Shows `name`, `stream`, `goal`, `hoursPerWeek`, and current `level` (`Level 1–3`) with an inline **Edit** toggle saved directly to `localStorage`.
  2. **Readiness Ring:** Circular SVG readiness indicator (`%` overall readiness toward the student's goal) that updates only on verified work.
  3. **Skill Bars (`Your skills`):** Labeled **"Starting point"** until proof is verified; after verification, animates smoothly and shows `"+N because you shipped <item>"`.
  4. **Shipped Timeline (`Your journey`):** Week-by-week timeline of verified work, or an inviting empty state pointing back to **This week**.

### Screen 5: `Hackathons` (Tab 3)
- **Visible items (3 max):**
  1. Simple header: **"Beginner-friendly hackathons"**.
  2. Curated hackathon cards (16px rounded) showing title, platform, deadline, `Match %` badge, and **one action button** (**"Add to this week"**).
  3. Optional **"Update project to match"** prompt after pinning a hackathon.

---

## 7. Empty, Loading & Error States

Every stateful or async screen must define all three states in plain language:

| State | Pattern & Copy Rules |
| :--- | :--- |
| **Loading** | Disable active button to prevent double-taps. Show calm spinner + stepped plain text (e.g., `"Checking your answers..."` → `"Picking this week's mission..."`; `"Reading your GitHub repo..."` → `"Checking your code..."`). |
| **Empty (`What you shipped`)** | Friendly icon + `"Nothing shipped yet."` + 1-line next step (`"Finish this week's mission and show your work to see it here."`) + secondary button to go to **This week**. |
| **Empty (`Hackathons`)** | `"No matching hackathons right now."` + `"Show all beginner hackathons"` button. |
| **Error (Network / API / GitHub 404)** | Never show raw error codes or stack traces. Explain what happened in 1 sentence and give the immediate fix: e.g., `"We couldn't see that GitHub repo. Make sure it's public, or switch to 'Paste code / explain'."` + **"Try again"** button. |
