# Real Dashboard — Streak, Due Today, Progress & Activity

## Status

In Progress

## Goals

- Replace the mock-data dashboard (`lib/mock-data.ts`) with real per-user queries; wire all four dashboard elements to live data.
- **Daily streak** — consecutive days with ≥1 study session, via a pure, unit-tested `computeStreak(days, today)` in `lib/study/streak.ts`, using the step-1 app-tz helper (`lib/study/time.ts`).
- **Due today** — single aggregated count of cards with `due_date <= end-of-today` across all owned decks (RLS-scoped `card → deck` join).
- **Per-deck progress** — reuse the step-2 aggregated new/learning/mastered query so `/vocabulary` and `/dashboard` share it (no N+1).
- **Recent activity** — most recent ~10 `study_session` rows: deck name, mode, cards reviewed, accuracy, relative time.
- Dashboard page: 4 real stat cards, the existing area chart fed real per-day review counts (last 14 days), and the real recent-activity table — **data swap, not a redesign**.
- Empty states for a brand-new user (streak 0, "No cards due", "No activity yet") with a CTA to Vocabulary.
- Wrap dynamic reads in `<Suspense>` with the existing skeleton style (per `cacheComponents`).
- Remove `lib/mock-data.ts` and its types after grep confirms zero remaining imports.

## Notes

- Server helpers live in `lib/dashboard.ts`, each RLS-scoped, keeping query-count low (no per-deck loops): `getStreak`, `getDueTodayCount`, `getDeckProgress`, `getRecentActivity(userId, limit=10)`.
- Streak decision: today counts if there's a session today; unbroken as long as each prior day back also had a session. Per-user tz remains a documented future refinement.
- All dashboard stats are per-request / dynamic — fetch inside page/`<Suspense>` boundaries, opt out of static caching, mirroring the profile fetch in the `(app)` layout.
- Keep `components/app/activity-chart.tsx` (the `"use client"` chart) — pass it real data.
- **Unit tests:** `computeStreak` and any daily-count bucketing helper are unit-tested (today-only=1, gap breaks it, yesterday-but-not-today, multiple sessions same day=1). Data-fetch helpers follow the repo PostgREST-chain norm. `npm test` green, `npm run build` passes, lint clean, `lib/mock-data.ts` deleted with zero dangling imports.
- **Out of scope:** per-user timezone, new charts/analytics beyond the existing area chart + activity table, auth-hardening, cross-deck "study all due" session.
- Spec: `context/features/10-real-dashboard.md` (Phase 5, study build step 3 of 3). Depends on `08-study-engine-sm2-flashcard` and `04`/`05`.

## History

<!--- Latest entry only. Full archive lives in context/feature-history.md
(not auto-loaded). On completion: append the full entry there, keep only the
newest one here. --->

- 2026-07-09 — **Study Modes — Type & Multiple Choice** completed on branch `feature/study-modes-type-mc` (merged to `main` via `--no-ff`, `920d188`). Spec: `context/features/09-study-modes-type-mc.md` (Phase 4, step 2 of 3). Added the two auto-graded modes on top of step 1's engine, reusing `reviewCard`/`startStudySession`/`endStudySession` unchanged (correct→`good`, incorrect→`again`). New pure, unit-tested helpers in `lib/study/`: `answer-match.ts` (`normalizeAnswer` trim/lowercase/deburr/collapse + `isCorrect` accepting translation or either synonym), `choices.ts` (`buildChoices` with an **injected shuffle** — no `Math.random()` inside — always length 4, distractors distinct/case-insensitive excluding answer & synonyms + `canUseMultipleChoice`), and `mode.ts` (`parseStudyMode`/`STUDY_MODES`). Refactored the monolithic `study-session.tsx` into a shared shell (session lifecycle/progress/exit/summary, now with an **accuracy** stat) that switches on `mode` to render focused `flashcard-view`/`type-view`/`multiple-choice-view` sharing a `card-back` reveal. Deck-detail Study button became a **mode-picker dropdown** (`study-mode-picker.tsx`) — MC disabled with a hint under 4 cards, all disabled at 0. The study **page** now reads/validates `?mode`, fetches the deck translation pool only for MC, and **redirects to flashcard (with a toast)** if MC is forced on a `<4`-card deck. No new server action. **Tests:** suite 92→**117** (+25: answer-match 10, choices 11, mode 4). `npm test` 117/117, `npm run build`, and `npm run lint` all pass. ⚠️ **Browser end-to-end verification was skipped at the user's request** — the spec's manual acceptance checks (live type/MC grading, due-date changes, MC-disabled on a <4-card deck, session logging with the right mode/accuracy) are covered by unit tests but not confirmed in the running app. No `origin` remote, so nothing was pushed. Full entry in `context/feature-history.md`. **Status: Completed.**
