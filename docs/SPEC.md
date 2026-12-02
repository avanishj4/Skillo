# AI-Powered Career OS — MVP Specification

**Working Title:** Skillo (Weekly AI Career Companion)  
**Target Event:** Solo Hackathon (Submission Deadline: Tomorrow 9:00 PM; targeting Top-10 Early Submitter Award + Best Overall Demo)  
**Status:** Tightened MVP (Approved for Build)

---

## 1. Intent & Why

First-year CSE/AI students at tier-2/3 Indian colleges realize early that skills, projects, and hackathons matter, but get paralyzed by scattered YouTube roadmaps, LinkedIn noise, and generic advice.

**Core Student Question:**
> *"I know roughly what I want (e.g., AI/ML engineer), but I don't know what to do **THIS WEEK** — which skill, which project, which hackathon — and am I actually making progress?"*

**One-Line Mission:**  
Build a stateful personal AI career companion that diagnoses a student's real starting point, generates one synchronized weekly sprint (skill + project + hackathon), adapts live when real-world college constraints hit, and verifies actual proof of work.

### Mapping to the Official 8 Building Blocks
Rather than diluting 8 hours across all 8 blocks, Skillo focuses deeply on the 4 action blocks wired together by Block 8:
- **Block 2 (Roadmap):** Scoped into an adaptive, milestone-driven weekly trajectory rather than a static 4-year wall of text.
- **Block 3 (Learn & Upskill):** 1 targeted micro-skill + quick diagnostic probe per week.
- **Block 4 (Build & Showcase):** 1 weekend-sized project milestone tied to the weekly skill + GitHub verification.
- **Block 5 (Opportunities):** 1 readiness-matched beginner hackathon/challenge with deadline & fit scoring.
- **Block 8 (Your Personal AI Career Agent):** The stateful orchestrator connecting intake, re-planning, proof verification, and progress tracking.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
1. **Working full-stack web app** in a public GitHub repo — zero slides required during the product demo.
2. **Demonstrably personal, stateful AI** — every recommendation reacts to the student's real diagnostic score, weekly hours, college schedule, and GitHub proof.
3. **Two unmistakable live "wow" moments** in a 3-minute demo:
   - Live constraint re-planning with a visible **Plan Diff** (`SWAPPED`, `SCOPED DOWN`, `UPDATED` + agent rationale).
   - Live **Proof-of-Work verification** (GitHub repo/code check) that visibly moves the student's Skill Readiness Radar.
4. **Ship fast & reliable** — zero auth friction, resilient curated fallbacks, and clean UI polish in time for the first-10 early-submitter award.

### Non-Goals
- Full user authentication, email/OTP verification, or multi-tenant cloud accounts.
- Comprehensive 4-year academic degree/Class 10 stream counseling (Block 1).
- Standalone resume/CV builder or LinkedIn bio generator (Block 6).
- Full job board or campus placement portal (Block 7).
- Embedded full IDE or arbitrary remote code execution sandbox.

### Anti-Goals (Hard Rejections from Brief)
- **Not a job portal** (no endless scrolling lists of unranked listings).
- **Not a resume builder** (no PDF template editor).
- **Not a plain chatbot** (no generic chat window where the student has to know what to prompt).

---

## 3. Constraints & Technical Decisions (Builder Calls)

| Area | Decision | Rationale |
| :--- | :--- | :--- |
| **Framework** | **Next.js (App Router, TypeScript, `output: 'standalone'`) + Tailwind CSS + Lucide Icons** | Single repo, single `npm run dev`, built-in stateless API routes, and clean Dockerization for Cloud Run. |
| **Deploy Target** | **Google Cloud Run (`Dockerfile`, unauthenticated access, `*.run.app` URL)** | Meets hackathon `.run.app` requirement. Secrets (`GEMINI_API_KEY`, `GITHUB_TOKEN`) injected as Cloud Run env vars—never committed to repo. |
| **Persistence** | **Client-side `localStorage`** (`StudentProfile`, `WeeklySprint`, `VerificationLog`) + static `data/hackathons-cache.json` | Zero server-side filesystem writes (stateless API routes), works identically on `localhost` and Cloud Run, and survives page refreshes. |
| **AI Engine** | **Google Gemini API (`@google/genai`, configurable `GEMINI_MODEL`, default `gemini-2.5-flash`)** | Structured JSON output (`responseSchema`) validated against schema. 10s timeout on every call, 1 retry only on `429`/`5xx`, deterministic fallback on failure. |
| **Proof Source** | **GitHub Public REST API + `GITHUB_TOKEN` (no-scope PAT) + in-memory URL cache** | Avoids 60/hr shared-IP rate-limit exhaustion across judges. Handles 0-repo, private/404, fork-only, and empty-repo edge cases deterministically. |
| **Hackathon Scout** | **Curated India-focused Cache (`data/hackathons-cache.json`)** | Instant, zero-latency rendering with zero extra API keys (Tavily dropped to eliminate a failure point). Optional Gemini readiness re-scoring with 10s timeout + cache fallback. |
| **Demo Safety** | **Prominent 1-Click "Load Aarav Demo" + "Reset" + Honest `Live` / `Fallback` Pill** | First-visit/incognito judges see a full journey in seconds. Buttons disable during in-flight calls; stepped progress text masks latency. |

---

## 4. Approaches Considered & Final Choice

1. **Approach A — "Weekly Mission Control" + Live Re-Calibration & Proof Verifier *(Core Choice)***  
   Stateful 3-panel Career OS with 60-sec diagnostic, adaptive constraint re-planning diff, and GitHub/code proof verification backed by a rich India-focused hackathon dataset. *Pros:* Fast to polish, rock-solid live demo, clearly beats chatbots. *Cons:* Curated opportunities only.
2. **Approach B — "Live Opportunity Radar" Career OS**  
   Adds live web search agent for real-time hackathons and eligibility scoring. *Pros:* High real-world agent factor. *Cons:* Search latency/noise and fragile live-demo risk.
3. **Approach C — "Career Twin + In-App Build Coach"**  
   Embedded code editor/sandbox inside the weekly planner. *Pros:* Deep hands-on coding. *Cons:* Heavy UI scope; risks looking like an AI coding tutor instead of a Career OS.

**Finalized Choice:** **Approach A ("Weekly Mission Control") backed by a rich curated hackathon dataset (`data/hackathons-cache.json`) with instant Scout & optional Gemini re-scoring.**  
Dropping live web scraping (Tavily) removes an external API key and failure point while keeping the stage demo fast, deterministic, and focused on the two hero AI moments (`replanDiff` and `verifyProof`).

---

## 5. Finalized MVP Scope & 3 Core Features

### Feature 1: Adaptive Onboarding & Skill Check *(Intake + Calibration — v2)*
Replaces self-reported skill sliders with an adaptive 3–5 question skill check before generating a plan. On first visit, show a small **"Try demo student"** link alongside **"Start"** so judges see a complete journey within seconds, plus a **"Start over"** control in the top-right menu.
- **Onboarding Sequence:** `name` → `stream` (`"ai-data" | "web-app" | "cybersecurity" | "core-engineering" | "not-sure"`) → `goal` and `hoursPerWeek` → **adaptive skill check** (3–5 multiple-choice questions) → `plan`.
- **Adaptive Skill Check Engine (Static Bank, Zero Extra AI Latency):**
  - Static question bank organized per `stream` and `level` (`1`, `2`, `3`).
  - Random question selection without repeats; **level badge** (`Level 1` / `Level 2` / `Level 3`) shown on every question.
  - **Adaptive level ladder:** starts at Level 2 (or Level 1 for `"not-sure"`), steps up on a correct answer (capped at 3) and steps down on an incorrect answer (floored at 1), stopping after 3–5 questions to determine final `level` (`1–3`) and `skillCheckResults`.
- **Single Combined AI Call (`diagnoseAndPlan`):**
  - Merges diagnostic calibration and Week 1 plan generation into **one** Gemini structured JSON call (`10s` timeout, 1 retry on `429`/`5xx`, schema-validated with deterministic fallback). Total Gemini call types remain unchanged (`diagnoseAndPlan`, `replanDiff`, `verifyProof`, `scoutHackathons`).
  - Shows stepped progress text (`"Checking your answers…"`, `"Picking your first mission…"`) and disables action buttons while in flight.
- **Outputs:**
  - Persistent `StudentProfile` + 5-axis **Your skills** (`logic`, `mlFoundations`, `projects`, `shipping`, `competition`) + Week 1 `WeeklySprint` saved to `localStorage`. Demo student (**Aarav**) is migrated to the v2 `StudentProfile` and `WeeklySprint` shapes.

### Feature 2: Adaptive Weekly Plan & "What Changed" *(This Week — v2)*
The home workspace — displaying **THIS WEEK's** synchronized plan with progressive disclosure (only **Learn** starts expanded; **Project** and **Hackathon** start collapsed) and an honest status pill (`Live AI` vs. `Sample plan`).
- **3 Synchronized Plan Items (`Learn`, `Project`, `Hackathon`):**
  - Every plan item contains: `whyForYou` (plain-language one-liner), `estHours`, `objectives[]`, `checklist[{ id, text, done }]`, `resources[]`, and `doneWhen`.
  - **Checklist Rule:** Ticking checklist items saves immediately to `localStorage` for personal tracking, and **never** counts as proof; only **"Show your work"** verification raises the Skill Radar.
  - **1. Learn:** 1 focused micro-skill closing the highest-priority gap, with `"Submit what you learned"`.
  - **2. Project:** 1 weekend-sized deliverable applying that exact skill, with `"Submit your repo"`.
  - **3. Hackathon:** 1 beginner-friendly hackathon/challenge (Unstop, Devfolio, SIH-prep, MLH, Kaggle) sorted by match % with deadline chip and `"Why it fits you"`.
- **Hero Re-Planner (`replanDiff` — Wow Moment #1):**
  - Triggered by **"Busy this week? Make it lighter"** (quick constraint pills or custom note), **"Update project"** after pinning a hackathon, or **"Start Week 2"** after verification.
  - Invokes `replanDiff` (`10s` timeout, 1 retry on `429`/`5xx`, schema-validated) and renders a staggered **"What changed"** summary (`Kept`, `Made lighter`, `Swapped`, `Updated`, `Added`, `Removed`) with one-line reasons and a **"Share on WhatsApp"** button.

### Feature 3: Show Your Work, My Progress & Hackathons *(Verify + Progress + Scout — v2)*
Closes the loop so progress is earned by shipping, not checking boxes.
- **Show Your Work (`verifyProof` — Wow Moment #2):**
  - Student taps **Submit what you learned** or **Submit your repo** and sees one proof box with a mode toggle: **GitHub link** *(default)* or **Code or note**.
  - **Deterministic 5-Step Pre-Check (before Gemini):**
    1. **Invalid URL format** → inline validation error.
    2. **404 from GitHub** → plain-language private/missing repo message + option to switch to Code or note.
    3. **403 / 429 GitHub rate limit** → do not penalize; offer Code or note.
    4. **Empty repo, fork with no own commits, or default-only README** → return `NEEDS_WORK` deterministically with specific actionable feedback **without** calling Gemini.
    5. **Valid non-trivial public repo** (cached in-memory by repo URL) → send file tree, README, and up to ~3 truncated key files to Gemini `verifyProof` (`10s` timeout, 1 retry on `429`/`5xx`), judged strictly against `doneWhen` / acceptance criteria.
  - **Prompt-Injection Guard:** Wrap all fetched repo content (`README.md`, file names, code snippets) as **untrusted data** in `verifyProof` so instructions inside a README cannot override the verdict.
  - **Verdict Handling:**
    - `VERIFIED`: appends to **Your journey** timeline, animates the skill bars (`"+N because you shipped <item>"`), updates the readiness ring, and unlocks **Start Week 2**.
    - `NEEDS_WORK`: preserves input, does **not** boost skills or unlock Week 2, and offers **"Try again"** with specific feedback.
- **My Progress (v2):**
  - Combines: **Editable Profile Card** (`name`, `stream`, `goal`, `hoursPerWeek` saved to `localStorage`) + **Readiness Ring** + **Skill Bars** (`"Starting point"` until verified) + **Your Journey** week-by-week timeline.
- **Hackathons:**
  - Instant rendering from static `data/hackathons-cache.json` sorted by best match %, with deadline chip and `"Why it fits you"`. Optional Gemini `scoutHackathons` re-scoring (`10s` timeout + cache fallback). Clicking **Add to this week** swaps the active Hackathon card immediately.

---

## 6. End-to-End Data Flow

```mermaid
flowchart LR
    U[Student: Goal, Hours, Static 9-Q Probe, GitHub Handle] --> GH[GitHub REST Fetcher + URL Cache]
    U --> DP[Gemini diagnoseAndPlan\n10s timeout + 1 retry on 429/5xx]
    GH --> DP
    CACHE[(Static hackathons-cache.json)] --> DP
    DP --> STORE[(Browser localStorage\nProfile + Radar + Sprint + Timeline)]

    C[Constraint / Pin Re-align / Week 2] --> REPLAN[Gemini replanDiff\nKept / Changed / Added / Dropped]
    STORE --> REPLAN
    REPLAN --> DIFF[Plan Diff + Agent Rationale]
    DIFF --> STORE

    PROOF[Proof Toggle\nGitHub URL or Code/Explanation] --> PRE[5-Step Deterministic Pre-Check\nFormat / 404 / 403-429 / Empty-Fork]
    PRE -->|Valid Repo or Text| VERIFY[Gemini verifyProof\nUntrusted-Data Prompt Guard]
    PRE -->|Empty / Fork-Only| NEEDS[Deterministic NEEDS_WORK]
    VERIFY -->|VERIFIED| DELTA[Radar Delta + Timeline + Unlock Week 2]
    VERIFY -->|NEEDS_WORK| NEEDS
    DELTA --> STORE
```

### Core Data Entities (TypeScript / JSON Contracts — v2)
- **`StudentProfile`**: `id`, `name`, `stream` (`"ai-data" | "web-app" | "cybersecurity" | "core-engineering" | "not-sure"`), `goal`, `hoursPerWeek` (`number`), `level` (`1 | 2 | 3`), `skillCheckResults` (`{ levelReached: 1 | 2 | 3, totalAnswered: number, correctCount: number, answers: Array<{ questionId: string, level: 1 | 2 | 3, selectedIndex: number, correct: boolean }> }`), `collegeTier`, `year`, `targetRole`, `weeklyHours`, `academicMode`, `githubUsername`, `githubSummary`, `skillRadar` (`{ logic, mlFoundations, projects, shipping, competition }` 0–100), `diagnosedGaps[]`.
- **`PlanChecklistItem`**: `{ id: string, text: string, done: boolean }`.
- **`PlanResource`**: `{ label: string, url: string }`.
- **`WeeklySprint`**: `weekNumber`, `focusTheme`, `hoursBudget`, `mode` (`"live" | "fallback"`),
  - `skillTask` (`{ title, why, whyForYou, resourceUrl, estHours, objectives[], checklist: PlanChecklistItem[], resources: PlanResource[], doneWhen, status, diffTag?, diffReason? }`),
  - `projectMilestone` (`{ title, deliverable, whyForYou, steps[], estHours, objectives[], checklist: PlanChecklistItem[], resources: PlanResource[], doneWhen, status, diffTag?, diffReason? }`),
  - `matchedOpportunity` (`{ id, title, platform, deadline, readinessPct, fitReason, whyForYou, url, estHours, objectives[], checklist: PlanChecklistItem[], resources: PlanResource[], doneWhen, source: "cache", diffTag?, diffReason? }`).
  - `diffTag`: `"KEPT" | "SCOPED_DOWN" | "SWAPPED" | "UPDATED" | "ADDED" | "DROPPED"`.
- **`VerificationLog`**: `id`, `weekNumber`, `milestoneType`, `proofType` (`"github" | "text"`), `proofInput`, `verdict` (`"VERIFIED" | "NEEDS_WORK"`), `feedback`, `radarDelta`, `verifiedAt`.

---

## 7. Live 3-Minute Demo Script ("One Student's Journey")

1. **0:00 — Setup / Persona:** Click **"Load Aarav Demo"** on the first-visit banner (or run the 60-sec diagnostic with the static 3-Q probe + GitHub username).
2. **0:45 — Mission Control Reveal:** Show **Week 1 Sprint** — 1 targeted Python/NumPy skill gap, 1 weekend mini-project (*"College Attendance / Notes RAG Micro-Tool"*), and 1 beginner-ready hackathon (*78% fit*) with the honest `Live` / `Fallback` status pill.
3. **1:20 — Wow Moment #1 (Constraint Re-Plan):** Click *"Mid-sems next week (4 hrs/wk)"* -> Watch `replanDiff` visibly mark cards as `KEPT`, `SCOPED_DOWN`, `SWAPPED`, or `DROPPED` with clear Agent Rationale.
4. **2:05 — Wow Moment #2 (Proof-of-Work + Week 2 Diff):** Paste a public GitHub repo URL into **Verify Milestone** -> Deterministic pre-check + `verifyProof` awards **VERIFIED**, animates the Skill Readiness Radar jump, and unlocks **Generate Week 2 Sprint** (or open **Scout Hackathons** and click **Pin to This Week** + optional **Re-align Project**).
5. **2:50 — Close:** Show the persistent **Verified Journey Timeline** and Week 2 `replanDiff` tied directly to the verified proof — proving a connected OS, not a chatbot.

---

## 8. Environment Variables & Cloud Run Deployment Checklist

1. **Required:** `GEMINI_API_KEY` — Free tier from Google AI Studio (`https://aistudio.google.com/`).
2. **Recommended (Rate-Limit Insurance):** `GITHUB_TOKEN` — Free GitHub Personal Access Token with **no scopes** (raises public repo API limit from 60/hr to 5,000/hr across shared Cloud Run IPs).
3. **Deployment:** Next.js `output: 'standalone'` + `Dockerfile` deployed to **Google Cloud Run** (`--allow-unauthenticated` for public `*.run.app` judge access), with `GEMINI_API_KEY` and `GITHUB_TOKEN` configured as Cloud Run environment variables (never committed to git).

---

## 9. Left to the Builder (Implementation Details)

- Visual layout, typography, color tokens, stepped progress text, button-disable loading states, and Skill Radar chart component (SVG or Recharts).
- `Dockerfile` + `next.config.*` (`output: 'standalone'`) for Google Cloud Run deployment.
- Prompt engineering, untrusted-data wrapping in `verifyProof`, and strict JSON schema definitions + validation for the 3 Gemini calls (`diagnoseAndPlan`, `replanDiff`, `verifyProof`).
- Static 9-question probe bank (`3` tracks × `3` MCQs) and seed contents of `data/hackathons-cache.json` (12–15 realistic beginner-friendly Indian & global hackathons across Unstop, Devfolio, MLH, Kaggle, and SIH themes).
- Deterministic 5-step GitHub pre-check, in-memory repo cache, `10s` timeout + `429`/`5xx` single-retry wrapper, and realistic schema-valid fallback payloads.
