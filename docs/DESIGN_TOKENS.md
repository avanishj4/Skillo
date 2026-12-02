# CompassOS Design System & Tokens

> **Domain:** Weekly AI Career Companion ("Weekly Mission Control") for first-year CSE/AI students  
> **Visual Direction:** Precision Editorial Mission Control — calm, high-clarity paper-and-ink light mode with deep teal focus, warm burnt-orange action accents, crisp hairline borders, and zero generic purple/neon AI gradients.  
> **Stack Target:** Next.js (App Router, TypeScript) + Tailwind CSS v4 (`@theme`) + Lucide Icons (`lucide-react`)

---

## 1. Design Principles

1. **Clarity over Hype:** No glowing gradients, glassmorphic blur soup, or dark-purple chatbot tropes. Every surface uses solid, high-contrast colors with `1px` hairline borders.
2. **Statefulness Made Visible:** The two hero AI moments—**Plan Diff** (`replanDiff`) and **Proof-of-Work Verification** (`verifyProof`)—each have dedicated, high-contrast semantic color tokens so changes are scannable in < 1 second.
3. **Accessible by Default:** All body and label text meets WCAG AA (`>= 4.5:1`); UI borders, icons, and focus rings meet `>= 3:1`. All interactive targets are `>= 44px` tall on touch viewports.
4. **Honest Feedback:** In-flight AI calls disable buttons and display stepped progress text; `Live` vs. `Fallback` mode pills are always distinct and legible.

---

## 2. Color Tokens

### 2.1 Core Surfaces & Ink

| Token | Hex | CSS Variable | Usage |
| :--- | :--- | :--- | :--- |
| **Canvas** | `#F6F8F8` | `--color-bg-canvas` | Page background behind Mission Control |
| **Surface** | `#FFFFFF` | `--color-bg-surface` | Sprint cards, Radar panel, Proof box, Scout drawer |
| **Subtle Surface** | `#EEF3F3` | `--color-bg-subtle` | Inset wells, code/explanation boxes, secondary pills |
| **Text Primary** | `#0F172A` | `--color-text-primary` | Headings, card titles, primary values (>15:1 on white) |
| **Text Secondary** | `#334155` | `--color-text-secondary` | Body copy, step descriptions, rationale (>9:1 on white) |
| **Text Muted** | `#52606D` | `--color-text-muted` | Helper text, timestamps, metadata (>5.5:1 on white) |
| **Border** | `#D5E0DF` | `--color-border` | Default `1px` card, divider, and input borders |
| **Border Strong** | `#94A3B8` | `--color-border-strong` | Hover borders, active input outlines |

### 2.2 Brand & Action Accents

| Token | Hex | CSS Variable | Usage |
| :--- | :--- | :--- | :--- |
| **Primary** | `#0F766E` | `--color-primary` | Primary actions, active tabs, radar baseline, focus ring (5.4:1 with white text) |
| **Primary Hover** | `#115E59` | `--color-primary-hover` | Hover state for primary buttons |
| **Primary Soft** | `#CCFBF1` | `--color-primary-soft` | Subtle highlight pills, active nav tint |
| **Primary Soft Ink** | `#115E59` | `--color-primary-soft-ink` | Text/icon on `primary-soft` |
| **Accent (CTA)** | `#C2410C` | `--color-accent` | Hero CTAs ("Verify Milestone", "Load Aarav Demo", "Generate Week 2") (5.1:1 with white text) |
| **Accent Hover** | `#9A3412` | `--color-accent-hover` | Hover state for accent CTAs |
| **Accent Soft** | `#FFEDD5` | `--color-accent-soft` | Radar delta tint, highlight callouts |
| **Accent Soft Ink** | `#9A3412` | `--color-accent-soft-ink` | Text/icon on `accent-soft` |

### 2.3 Semantic, Verification & Plan Diff Tokens

| State / Tag | Background (`--color-*-bg`) | Border (`--color-*-border`) | Ink (`--color-*-ink`) | Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Verified / Live / Added** | `#DCFCE7` | `#86EFAC` | `#166534` | `VERIFIED` verdict, `Live` mode pill, `ADDED` diff tag |
| **Needs Work / Warning / Scoped Down** | `#FEF3C7` | `#FCD34D` | `#92400E` | `NEEDS_WORK` verdict, `Fallback` pill, `SCOPED_DOWN` diff tag |
| **Error / Dropped** | `#FEE2E2` | `#FCA5A5` | `#991B1B` | Validation errors, `404`/empty repo notice, `DROPPED` diff tag |
| **Swapped** | `#E0F2FE` | `#7DD3FC` | `#075985` | `SWAPPED` diff tag (opportunity or task replaced) |
| **Updated** | `#CCFBF1` | `#5EEAD4` | `#115E59` | `UPDATED` diff tag (re-aligned milestone) |
| **Kept** | `#F1F5F9` | `#CBD5E1` | `#334155` | `KEPT` diff tag (unchanged during re-plan) |

### 2.4 Skill Readiness Radar Tokens

| Element | Value | CSS Variable |
| :--- | :--- | :--- |
| **Baseline Stroke** | `#0F766E` | `--color-radar-base-stroke` |
| **Baseline Fill** | `rgba(15, 118, 110, 0.18)` | `--color-radar-base-fill` |
| **Verified Delta Stroke** | `#C2410C` | `--color-radar-delta-stroke` |
| **Verified Delta Fill** | `rgba(194, 65, 12, 0.18)` | `--color-radar-delta-fill` |
| **Grid & Axis Lines** | `#CBD5E1` | `--color-radar-grid` |

---

## 3. Typography Scale

### 3.1 Font Families
- **Sans (UI & Headings):** `'IBM Plex Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif` (`--font-sans`)
- **Mono (URLs, Diff Tags, Tabular Numbers):** `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace` (`--font-mono`)

### 3.2 Type Scale

| Token | Size | Line Height | Weight | Tracking | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Display (`3xl`)** | `1.875rem` (30px) | `1.2` (36px) | `700` | `-0.02em` | Diagnostic / Hero title |
| **H1 (`2xl`)** | `1.5rem` (24px) | `1.25` (30px) | `700` | `-0.015em` | Mission Control week header |
| **H2 (`xl`)** | `1.25rem` (20px) | `1.3` (26px) | `600` | `-0.01em` | Section headers (Radar, Timeline, Scout) |
| **H3 (`lg`)** | `1.125rem` (18px) | `1.35` (24px) | `600` | `-0.005em` | Sprint Card titles |
| **Body (`base`)** | `0.9375rem` (15px) | `1.55` (23px) | `400` | `0` | Card descriptions, agent rationale, steps |
| **Small (`sm`)** | `0.8125rem` (13px) | `1.45` (19px) | `500` | `0` | Form labels, constraint pills, button text |
| **Micro (`xs`)** | `0.75rem` (12px) | `1.35` (16px) | `600` | `0.03em` | Diff tags (`KEPT`, `SWAPPED`), `Live`/`Fallback` pills, metadata |

*Rule:* Use `font-variant-numeric: tabular-nums` on all hour budgets (`4 hrs/wk`), readiness scores (`78%`), and radar axis values.

---

## 4. Spacing, Layout & Radius Rules

### 4.1 Spacing Scale (4px Base Unit)

| Token | Value | CSS Variable | Common Usage |
| :--- | :--- | :--- | :--- |
| **1** | `4px` (`0.25rem`) | `--space-1` | Tight icon-to-label gaps, badge padding-y |
| **2** | `8px` (`0.5rem`) | `--space-2` | Inline element gaps, pill padding-x |
| **3** | `12px` (`0.75rem`) | `--space-3` | Stack gap between form label & input, list items |
| **4** | `16px` (`1rem`) | `--space-4` | Compact card padding (mobile), grid gap (mobile) |
| **5** | `20px` (`1.25rem`) | `--space-5` | Standard card padding (desktop) |
| **6** | `24px` (`1.5rem`) | `--space-6` | Mission Control column/section gap |
| **8** | `32px` (`2rem`) | `--space-8` | Major vertical section separation |
| **12** | `48px` (`3rem`) | `--space-12` | Page top/bottom breathing room |

### 4.2 Breakpoints & Layout Grid
- **Max Container Width:** `1280px` (`80rem`), centered with `16px` horizontal padding on mobile (`375px`), `24px` on tablet (`768px`+), and `32px` on desktop (`1280px`+).
- **Mission Control Desktop (`>= 1024px`):** 12-column grid (`gap-6`):
  - **Left/Main (`8 cols`):** Active Weekly Sprint (3 synchronized cards: Skill, Project, Opportunity) + Constraint Re-Planner bar.
  - **Right Rail (`4 cols`):** Skill Readiness Radar + Verified Journey Timeline.

### 4.3 Border Radius & Elevation
- `--radius-sm`: `6px` — Diff tags, status pills, inline code blocks
- `--radius-md`: `8px` — Buttons, inputs, segmented mode toggles
- `--radius-lg`: `12px` — Sprint cards, Radar container, Modals/Drawers
- `--radius-full`: `9999px` — Quick constraint pills, `Live`/`Fallback` indicator
- **Elevation:** Flat by default (`1px solid var(--color-border)`). Only floating drawers/modals use `--shadow-overlay: 0 8px 24px -4px rgba(15, 23, 42, 0.12)`.

---

## 5. Component States & Interaction Rules

### 5.1 Motion & Transitions
- **Duration:** `150ms` (`--duration-fast`) for hover/focus/press; `250ms` (`--duration-normal`) for radar polygon delta & diff badge entrance.
- **Easing:** `cubic-bezier(0.2, 0.8, 0.2, 1)` (`--ease-standard`).
- **Reduced Motion:** Under `@media (prefers-reduced-motion: reduce)`, all transitions and radar animations collapse to `0.01ms`.

### 5.2 Interactive States Matrix

| Component | Default | Hover | Focus-Visible | Active / Selected | Disabled / In-Flight |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Primary Button** | `bg-primary` `#0F766E`, white text | `bg-primary-hover` `#115E59` | `2px` solid `#0F766E`, `2px` offset | `opacity-95` (no layout shift) | `opacity-50`, `cursor-not-allowed`, stepped progress text |
| **Accent CTA Button** | `bg-accent` `#C2410C`, white text | `bg-accent-hover` `#9A3412` | `2px` solid `#C2410C`, `2px` offset | `opacity-95` | `opacity-50`, `cursor-not-allowed` |
| **Secondary / Constraint Pill** | `bg-surface`, `border-border`, `text-primary` | `bg-subtle`, `border-border-strong` | `2px` solid `#0F766E`, `2px` offset | `bg-primary-soft`, `border-primary`, `text-primary-soft-ink` | `opacity-50`, `cursor-not-allowed` |
| **Sprint Card** | `bg-surface`, `1px solid border` | `border-border-strong` | `focus-within:ring-2` on interactive controls | Left `3px` accent bar matching diff/verified status | Subdued `opacity-65` if `DROPPED` (with strikethrough title) |
| **Text / URL Input** | `bg-surface`, `1px solid border`, `min-h-[44px]` | `border-border-strong` | `2px` solid `#0F766E`, `0px` offset | — | `bg-subtle`, `text-muted`, `cursor-not-allowed` |
| **Input Error State** | `border: #DC2626`, `bg: #FEF2F2` | — | `2px` solid `#DC2626` | — | Inline error message in `#991B1B` (`13px`) |

---

## 6. Tailwind CSS Integration

Tokens are configured in [globals.css](file:///c:/promptwars/src/app/globals.css) using Tailwind CSS v4 `@theme inline` so semantic classes like `bg-bg-canvas`, `bg-primary`, `text-text-primary`, `border-border`, `bg-diff-swapped-bg`, and `font-mono` work directly without arbitrary `[var(...)]` utilities.

If using Tailwind CSS v3 instead of v4, map the same `:root` variables inside `tailwind.config.ts` under `theme.extend.colors` and `theme.extend.fontFamily`.
