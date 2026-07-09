# Study Engine — SM-2, Queue & Flashcard Mode

> **Study build — step 1 of 3.** Depends on `05-deck-detail-manual-cards.md`
> (the `card` table with its inert SM-2 columns). First feature of Phase 4.

## Goal

Make decks **studiable**. Build the spaced-repetition core: a due-card
**queue**, the **SM-2 scheduling algorithm** that updates a card's SR state on
each review, the first learning mode (**flashcard** with self-rating), and
**study-session logging** so streak/stats have real data later. The `card`
table's SR columns (`ease_factor`, `interval_days`, `repetitions`, `due_date`,
`last_reviewed_at`, `status`) stop being inert and start being written.

Route: `/vocabulary/decks/[deckId]/study` (linked from a **Study** button on the
deck detail page). This step ships **flashcard mode only**; type and
multiple-choice arrive in step 2 (`09-study-modes-type-mc.md`).

## Decisions locked in this spec

- **Algorithm: classic SM-2** (SuperMemo family, per the overview). Rating →
  quality `q`: `again = 1`, `hard = 3`, `good = 4`, `easy = 5`.
  - `q < 3` (**lapse**): `repetitions = 0`, `interval_days = 1`,
    `ease_factor` decreased (floor **1.3**), `status = 'learning'`.
  - `q >= 3` (**pass**): `repetitions += 1`; interval grows
    `repetitions == 1 → 1`, `== 2 → 6`, else `round(interval_days * ease_factor)`;
    `ease_factor` nudged by the standard SM-2 formula
    (`ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))`), floored at 1.3.
  - `due_date = start-of-today (user tz) + interval_days`;
    `last_reviewed_at = now()`.
- **"Mastered" threshold** (locks overview open-question #4):
  `status = 'mastered'` when `interval_days >= 21` **and**
  `ease_factor >= 2.0`; otherwise `'learning'` once reviewed; `'new'` only
  while never reviewed. Recomputed every review (a lapse can drop
  mastered → learning).
- **The queue is due-based.** A card is *due* when `due_date <= now()`. New
  cards (`due_date` defaults to `now()`) are immediately due. Order:
  **new cards first, then by `due_date` ascending**; cap a session at **50**
  cards (configurable constant) to bound length. No re-queue of `again` cards
  within the same session for now (they simply become due again for the next
  session) — keep step 1 simple; note it as a future refinement.
- **SR math is pure and lives in `lib/`** (`lib/study/sm2.ts`) so it unit-tests
  directly with no mocking — same pattern as `lib/csv.ts` / `lib/schemas/*`.
  The `"use server"` action only orchestrates DB reads/writes around it.
- **Timezone:** day boundaries (for `due_date` rounding and, later, streaks)
  are computed against a **single app timezone constant** for now
  (`lib/study/time.ts`, default `UTC`), leaving per-user tz as a documented
  future refinement (overview open-question #5). Keep the boundary logic in one
  helper so switching later is a one-place change.

## Requirements

### Data / schema

One migration (consult the vendored `supabase` /
`supabase-postgres-best-practices` skills):

- **`study_session`**: `id` uuid PK; `user_id` FK → `profile(id)`
  `on delete cascade`, indexed; `deck_id` FK → `deck(id)` `on delete cascade`,
  indexed; `mode` text not null CHECK in `flashcard | type | multiple_choice`;
  `started_at` timestamptz default `now()`; `ended_at` timestamptz nullable;
  `cards_reviewed` int default 0; `correct_count` int default 0;
  `created_at`. Index `(user_id, started_at)` for streak/recent-activity reads.
- **RLS**: direct owner check on `user_id` (`(select auth.uid()) = user_id`);
  SELECT/INSERT/UPDATE policies (INSERT `WITH CHECK`, UPDATE `USING` +
  `WITH CHECK`); grant to `authenticated`. Run `get_advisors` after.
- **No new columns on `card`** — the SR columns already exist; this feature
  starts *writing* them.
- Hand-written type: `types/study.ts` (`StudySession`, `StudyMode`, `Rating`,
  `QueueCard`).

### SR core (`lib/study/sm2.ts`, pure)

- `RATINGS` / quality map (`again|hard|good|easy → q`).
- `schedule(card, rating, today) → { easeFactor, intervalDays, repetitions,
  dueDate, status, lastReviewedAt }` — the full SM-2 update above. Takes only
  the SR fields it needs; returns the new SR state. **No I/O.**
- `deriveStatus(intervalDays, easeFactor, hasBeenReviewed)` — the mastered
  threshold rule, reused by `schedule`.
- Thoroughly unit-tested (`lib/study/sm2.test.ts`): again/hard/good/easy from a
  new card; ease floor at 1.3; interval progression `1 → 6 → ×ef`; lapse resets
  reps/interval; mastered crossing at 21 days + ease ≥ 2.0; a mastered card
  lapsing back to learning.

### Queue building (`lib/study/queue.ts`, pure where possible)

- `orderQueue(cards, now, limit)` — new-first then `due_date` asc, capped at the
  session limit; unit-tested. The action fetches the deck's due cards
  (`due_date <= now()`, RLS-scoped) and passes them through this.

### Study session flow

- **Server page** `/vocabulary/decks/[deckId]/study`: server component;
  `notFound()` on RLS miss / non-UUID deck id. Fetch the due queue. If **empty**
  (nothing due), render a friendly "All caught up 🎉 — nothing due in this deck"
  state with a **Back to deck** link (and the soonest `due_date` if any cards
  exist but none are due yet). Otherwise render the client study session.
- **Client session component** (`components/app/study/study-session.tsx`):
  single-card, single-column, touch-friendly (large tap targets), a
  **progress indicator** (`n / total`), and an **Exit** control back to the deck.
  Flashcard UI: show `word`; **flip** (smooth animation, per overview
  micro-interactions) to reveal `translation`, both synonyms, and all three
  example pairs; then the four rating buttons **again / hard / good / easy**.
  Advance to the next card until the queue is exhausted → **session summary**
  (cards reviewed, correct/again counts) with **Study again** (re-pull) and
  **Back to deck**.
- **Server Actions** (`actions/study.ts`):
  - `startStudySession(deckId, mode)` → insert a `study_session` row (owner from
    verified claims), return its id.
  - `reviewCard(cardId, rating, sessionId)` → load the card's SR state
    (RLS-scoped), run `schedule(...)`, `update` the card's SR columns, and bump
    the session's `cards_reviewed` (+`correct_count` when `q >= 3`). Returns
    `{ success, data, error }`.
  - `endStudySession(sessionId)` → set `ended_at`.
  - All actions: Zod-validate inputs, owner via claims (RLS-backed),
    `{ success, data, error }` pattern. Card SR updates don't need
    `revalidatePath` mid-session (client holds queue state); revalidate the deck
    detail + `/vocabulary` on session end so progress badges refresh.
- **Deck detail page**: add a **Study** button (primary) in the header; disable
  it (with a hint) when the deck has **0 cards**. Optionally show a small
  "N due" count next to it.

### Conventions / acceptance

- Server components by default; `"use client"` only for the session UI; strict
  TS (no `any`); shadcn primitives via CLI only; `cn()` for classes.
- **Unit tests** for `lib/study/sm2.ts` and `lib/study/queue.ts` (pure), plus an
  `actions/study.ts` flow test through the Supabase mock (review updates SR
  state, session counters increment, unauth rejected) — matching the repo's
  action-test pattern (`tests/helpers/supabase-mock.ts`).
- `npm test` green, `npm run build` passes, lint clean.
- Verified in the browser: study a deck end-to-end; ratings change the next
  `due_date` (again → due tomorrow, good/easy → further out); `status` flips to
  `learning`/`mastered` and the deck progress badges update after the session;
  the empty/all-caught-up state shows when nothing is due.

## Out of scope

- **Type & multiple-choice modes** — step 2 (`09-study-modes-type-mc.md`).
  This ships flashcard only; `mode` is stored so sessions are mode-tagged now.
- **Real dashboard** (streak, due-today across decks, recent activity) — step 3
  (`10-real-dashboard.md`). This feature *produces* `study_session` rows; the
  dashboard *reads* them.
- **Per-user timezone** and **intra-session re-queue of `again` cards** — noted
  as future refinements above.
- Cross-deck / "study all due" — sessions are per-deck for now.
