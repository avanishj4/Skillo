# Skillo — Design Language & Component Guide

Extracted directly from `src/app/globals.css`, `src/app/layout.tsx`, `src/lib/motion.ts`, and `src/components/ui/*`.

---

## 1. Color Tokens & Contrast Rules

Source palette: Periwinkle (`#C6D4FF`), Slate (`#7A82AB`), Teal (`#307473`), Deep Green (`#12664F`), Aqua (`#2DC2BD`).

| Token | Value | Ink / Pairing | Usage |
| :--- | :--- | :--- | :--- |
| `--color-bg-canvas` | `#F4F7FF` | `#0D2622` (`--color-text-primary`) | Page canvas (periwinkle-tinted off-white) |
| `--color-bg-surface` | `#FFFFFF` | `#0D2622` (`--color-text-primary`) | Elevated panels, inputs, modal body |
| `--color-bg-subtle` | `#E9ECF5` | `#0D2622` | Subtle neutral containers |
| `--color-text-primary` | `#0D2622` | on `#F4F7FF` / `#FFFFFF` | Headings, primary copy, dark-teal toast bg |
| `--color-text-secondary` | `#213B37` | on `#F4F7FF` / `#FFFFFF` | Body copy, descriptions |
| `--color-text-muted` | `#475E5B` | on `#F4F7FF` / `#FFFFFF` | Supporting labels, timestamps |
| `--color-backdrop` | `rgba(13, 38, 34, 0.42)` | — | Modal & sheet backdrop |
| `--color-periwinkle` | `#C6D4FF` | `#0D2622` | Today's tasks card, current roadmap month |
| `--color-periwinkle-soft` | `#E5ECFF` | `#0D2622` | Soft modal header, preset chips |
| `--color-aqua` | `#2DC2BD` | `#0D2622` | Matched opportunity card, streak/intense accents |
| `--color-aqua-soft` | `#DEF5F4` | `#0D2622` | Active nav pill, soft aqua header |
| `--color-slate` | `#7A82AB` | Graphic / large only | Roadmap SVG connectors, muted tracks (never small body text on `#7A82AB`) |
| `--color-slate-soft` | `#E9ECF5` | `#0D2622` | Neutral flat chips, upcoming roadmap cards |
| `--color-teal` | `#307473` | `#FFFFFF` | Primary brand actions, This week's tasks card |
| `--color-teal-soft` | `#E1EFEF` | `#0D2622` | Secondary surface, progress indicator well |
| `--color-deep-green` | `#12664F` | `#FFFFFF` | Primary hover, verified/complete actions |
| `--color-deep-green-soft` | `#DFF0EA` | `#0D2622` | Completed task/month surface, verified badge |
| `--color-warning-bg` | `#F6ECD6` | `#5A3D08` (`--color-warning-ink`) | Made lighter / warning badges |
| `--color-error-bg` | `#FCE4E4` | `#7F1D1D` (`--color-error-ink`) | Errors, needs-work status |
| `--color-urgent-bg` | `#FCE4E4` | `#7F1D1D` (`--color-urgent-ink`) | Urgent deadlines (`<= 3 days`) |

**Tinted Card Style:** Cards use solid flat fills (`bg-periwinkle` + `#0D2622` ink, `bg-teal` + `#FFFFFF` ink, `bg-aqua` + `#0D2622` ink, `bg-deep-green-soft` + `#0D2622` ink, `bg-slate-soft` + `#0D2622` ink) with **zero borders, zero outlines, and zero translucent washes**.

---

## 2. Typography, Spacing, Radius & Shadows

- **Fonts (`src/app/layout.tsx` via `next/font/google`):**
  - Display (`--font-display`): `Plus Jakarta Sans` (weights `600`, `700`) for `h1`, `h2`, `h3` (`text-wrap: balance` on `h1, h2`)
  - Body (`--font-sans-google`): `Inter` (weights `400`, `500`, `600`)
  - Mono (`--font-mono-stack`): `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`
- **Type Scale (`src/app/globals.css`):**
  - Base `html`: `17px` (`1.0625rem` `--text-body`, `line-height: 1.55`)
  - `--text-display`: `clamp(2.5rem, 3.2vw + 1.4rem, 3.75rem)`
  - `--text-h1`: `clamp(1.875rem, 1.1vw + 1.4rem, 2.5rem)`
  - `--text-h2`: `clamp(1.375rem, 0.4vw + 1.2rem, 1.5rem)`
  - `--text-sm`: `0.9375rem` | `--text-label`: `0.875rem`
  - Numeric alignment: `.tabular-nums` (`font-variant-numeric: tabular-nums`)
- **Spacing & Radius:**
  - `--radius-sm`: `12px` (`rounded-xl` for buttons, inputs)
  - `--radius-md`: `16px` (`rounded-2xl` for cards, panels)
  - `--radius-lg`: `22px` (large modals/feature cards)
  - `--radius-full`: `9999px` (pills, badges, sliders, toasts)
- **Shadows (floating overlays & interactive cards only):**
  - `--shadow-overlay`: `0 18px 40px -12px rgba(13, 38, 34, 0.16)`
  - `--shadow-card`: `0 8px 20px -10px rgba(13, 38, 34, 0.1)`
- **Button Styles:**
  - Minimum tap target `min-h-[44px]` (`44px`+)
  - Primary: solid `bg-teal text-white`, hover lift `translateY(-1px)` via `.btn-primary-hover` (`@media (hover: hover) and (pointer: fine)`), active press `scale(0.97)`
  - Disabled `.btn-primary-hover:disabled`: `bg-slate-soft text-text-secondary` (no washed-out opacity)
  - Focus ring: `:focus-visible { outline: 2px solid var(--color-teal); outline-offset: 2px; }`

---

## 3. Motion Rules (`src/lib/motion.ts` & `src/app/globals.css`)

- **Properties:** `transform` and `opacity` only (GPU-composited, zero layout thrash).
- **Durations:**
  - `--duration-fast`: `160ms` / `uiFast: 0.18s` (presses, micro-states)
  - `--duration-tab`: `200ms` (tabs/segmented indicators)
  - `--duration-base`: `240ms` / `uiBase: 0.24s` (`modalEnter: 0.24s`, `modalExit: 0.16s`)
  - `--duration-slow`: `320ms` / `uiSlow: 0.32s`
  - `expansion: 0.42s` (shared-element `layoutId` card-to-modal expansion)
- **Easing:**
  - Enter: `cubic-bezier(0.22, 1, 0.36, 1)` (`MOTION_EASE_ENTER`)
  - Exit: `cubic-bezier(0.4, 0, 1, 1)` (`MOTION_EASE_EXIT`)
  - Spring: `CARD_SPRING` (`stiffness: 320, damping: 30, mass: 0.9`) & `EXPAND_SPRING` (`duration: 0.42, bounce: 0.08`)
- **Reduced Motion:** `prefersReducedMotion()` and `@media (prefers-reduced-motion: reduce)` disable continuous loops, bursts, and 3D flips (falling back to settled states or quick opacity crossfades).

---

## 4. UI Patterns & Shared Components to Reuse

- **Modal / Mobile Sheet (`src/components/ui/modal.tsx` — `AppModal`):**
  - Coloured header band (`periwinkle-soft`, `teal-soft`, `aqua-soft`, `deep-green-soft`, `slate-soft`), scrollable body only, fixed footer, `sm | md | lg | xl` sizes, `fullScreenMobile` option.
  - Built-in focus trap & focus restoration, scrollbar-gutter-safe body scroll lock (`src/lib/scroll-lock.ts`), `Escape` / backdrop close, and 1:1 drag-to-dismiss on mobile bottom sheets.
- **Toast (`src/components/ui/toast.tsx` — `ToastBanner`):**
  - Bottom-centre pill in `bg-text-primary` (`#0D2622`) with `#FFFFFF` ink, optional `bg-aqua` Undo pill button, 4s auto-dismiss (pauses on hover/focus), `aria-live="polite"`, replaces rather than stacks.
- **Sliders (`src/components/ui/weekly-hours-slider.tsx` & `src/components/ui/duration-slider.tsx`):**
  - Accessible pill sliders with `role="slider"`, keyboard arrow support, whole-step snapping, tick marks, and `aria-describedby` live summary captions. `WeeklyHoursSlider` (`2–24h`, ticks every `4h`) shows `Light / Steady / Focused / Intense` bands and a reduced-motion-safe Aqua glow + 9-particle burst at max.
- **Badges & Indicators (`src/components/ui/badge.tsx`, `src/components/ui/indicator.tsx`):**
  - `Badge` / `DiffBadge` and `Indicator` (`status`, `level`, `deadline`, `streak`, `progress`) — use these instead of ad-hoc pill markup.
- **Card Stack (`src/components/ui/fan-deck-card.tsx` — `FanDeckCard`):**
  - 3-card interactive deck (`Today's tasks`, `This week's tasks`, `Matched opportunity`) with hover/focus fan arc, click-to-lift, swipe/arrow navigation, and `layoutId` shared-element expansion into `DeckDetailModal`.

---

## 5. Do's, Don'ts & Design References

- **Do:**
  - Use solid fill contrast and generous spacing (`8px` rhythm) for hierarchy.
  - Keep progressive disclosure: show primary fields/actions first, reveal depth on tap/click.
  - Reuse `AppModal`, `ToastBanner`, `Badge`, `Indicator`, `FanDeckCard`, and the pill sliders.
- **Don't:**
  - Never add borders/outlines or translucent glassmorphism to cards, chips, or badges.
  - Never put white text on `#7A82AB` (Slate) or `#2DC2BD` (Aqua).
  - Never add emojis, decorative icons, or sparkle/AI clichés.
- **Reference Patterns Used:**
  - **Fan Deck card stack:** Layered physical-hand card fan (`FanDeckCard`) for Home's 3 core surfaces.
  - **Zigzag pinned roadmap cards:** Numbered tilted month cards (`01`, `02`, ...) with top pin clasps alternating left/right and dashed `--color-slate` SVG connectors (`RoadmapModal.tsx`).
  - **3D perspective carousel:** `OpportunityCarousel.tsx` with `±340px` desktop card spacing, scaled/angled neighbors, and 2-line ellipsis titles with full accessible labels.
