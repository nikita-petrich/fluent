# Real Dashboard — Streak, Due Today, Progress & Activity

> **Study build — step 3 of 3.** Depends on
> `08-study-engine-sm2-flashcard.md` (writes `card` SR state and produces
> `study_session` rows) and `04`/`05` (real decks & cards). Completes Phase 5.

## Goal

Replace the **mock-data dashboard** (`lib/mock-data.ts` — `mockDecks`,
`mockDailyReviews`, `mockStudySessions`) with **real per-user queries**. The
`/dashboard` page currently renders placeholder stats, a mock 14-day chart, and a
mock recent-activity table; this feature wires all four dashboard elements from
the overview to live data: **daily streak**, **cards due today (across all
decks)**, **per-deck progress**, and **recent activity**.

## Decisions locked in this spec

- **Streak = consecutive days with ≥ 1 study session**, computed against the
  same **app timezone helper** introduced in step 1 (`lib/study/time.ts`) so the
  day boundary is consistent with `due_date` rounding. Today counts if there's a
  session today; the streak is unbroken as long as each prior day back also had
  a session. (Per-user tz remains the documented future refinement.)
- **Due today = cards with `due_date <= end-of-today` across all the user's
  decks** — a single aggregated count, RLS-scoped, joining `card → deck`.
- **Per-deck progress** reuses the existing single aggregated
  new/learning/mastered query already powering the `/vocabulary` grid (step 2) —
  the dashboard shows the same counts, no N+1.
- **Recent activity** = the user's most recent `study_session` rows (e.g. last
  10), each showing deck name, mode, cards reviewed, accuracy, and relative time.
- **All dashboard stats are per-request / dynamic** (they change as the user
  studies) — under `cacheComponents`, fetch inside the page/`<Suspense>`
  boundaries and opt out of static caching as needed, mirroring the profile
  fetch precedent in the `(app)` layout.
- **`lib/mock-data.ts` is removed** once nothing imports it (dashboard was the
  last consumer after step 2 wired the grid to real data). Delete the file and
  its types only after grepping for zero references.

## Requirements

### Data reads (server, `lib/dashboard.ts`)

Pure-ish server helpers (Supabase reads + small in-JS folding), each RLS-scoped
to the authenticated user; **keep query-count low** (no per-deck loops):

- `getStreak(userId)` — read distinct session days (ordered desc), fold to a
  consecutive-day count via a pure helper `computeStreak(days, today)` in
  `lib/study/streak.ts` (**unit-tested**: today-only = 1, gap breaks it,
  yesterday-but-not-today handling, multiple sessions same day = 1).
- `getDueTodayCount(userId)` — one count query over `card` joined to owned
  `deck`, `due_date <= end-of-today`.
- `getDeckProgress(userId)` — reuse/extract the step-2 aggregated
  status-count query so both `/vocabulary` and `/dashboard` share it.
- `getRecentActivity(userId, limit = 10)` — recent `study_session` rows with
  deck name (join), mapped to a display type.

### Dashboard page (`app/(app)/dashboard/page.tsx`)

- Convert to real data: **4 stat cards** (🔥 streak, 📌 due today, plus two of
  the existing tiles repurposed to real numbers — e.g. total cards, mastered),
  the **reviews area chart** fed from real per-day review counts
  (derive daily counts from `study_session` over the last 14 days; keep the
  existing `components/app/activity-chart.tsx`, just pass real data), and the
  **recent-activity table** fed from `getRecentActivity`.
- Preserve the existing layout/visual design (stats row → chart →
  recent-activity table) — this is a **data swap, not a redesign**.
- **Empty states:** a brand-new user with no sessions sees a friendly zero
  state (streak 0, "No cards due", "No activity yet — start studying") and a CTA
  to **Go to a deck / Vocabulary**, not broken/empty widgets.
- Wrap dynamic reads in `<Suspense>` with the existing skeleton style
  (`loading.tsx` precedent) as required by `cacheComponents`.

### Cleanup

- Remove `lib/mock-data.ts` and its now-unused types/exports **after** grep
  confirms no remaining imports (dashboard is the last consumer). If anything
  else still imports it, migrate that first or note it.

### Conventions / acceptance

- Server components fetch directly with the server client; `"use client"` only
  where already required (the chart). Strict TS; no `any`; shadcn via CLI.
- **Unit tests:** the pure folding helpers — `computeStreak`
  (`lib/study/streak.ts`) and any daily-count bucketing helper — are unit-tested
  (`*.test.ts`). Data-fetch helpers that are straight PostgREST chains follow
  the repo norm (covered via the pure helpers + a light action/read flow test if
  practical). `npm test` green.
- `npm run build` passes; lint clean; `lib/mock-data.ts` deleted with zero
  dangling imports.
- Verified in the browser: after completing a study session (step 1/2),
  the dashboard shows a streak of ≥ 1, an accurate due-today count that drops as
  cards are pushed out, per-deck progress matching the vocabulary grid, and the
  new session in recent activity; a fresh account shows the zero state.

## Out of scope

- **Per-user timezone** for the day boundary — still the app-tz constant from
  step 1 (documented future refinement).
- New charts/analytics beyond the existing area chart + activity table
  (no heatmaps, no per-mode breakdowns) — data swap only.
- Any auth-hardening work (email verification, Google auth, etc.) — those are
  separate, later-numbered specs.
- Cross-deck "study all due" launch from the dashboard — could link to decks,
  but a unified cross-deck study session is not built here.
