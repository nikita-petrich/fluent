# SM-2 Study Engine — Research & Design

> Research output for `context/research/sm2-study-engine-research.md`.
> Generated 2026-07-09 against the live `fluent` dev DB (`etweuchyetglyhlgikwj`),
> `supabase/migrations/`, `types/card.ts`, `actions/card.ts`, and
> `context/project-overview.md`. This is **planning documentation only** — no code
> or schema was changed. It maps SM-2 onto Fluent's existing schema, flags exactly
> what a new migration must add, and resolves open questions #2–#5.

## TL;DR

- The `card` table **already carries every SM-2 column** you need (`ease_factor`,
  `interval_days`, `repetitions`, `due_date`, `last_reviewed_at`, `status`), defaulted
  inert. A new card is created **due immediately** (`due_date default now()`). No card
  schema change is required for the algorithm itself.
- **`study_session` does not exist** — the dashboard still runs on `lib/mock-data.ts`.
  The one required migration is: create `study_session` (+ RLS + index).
- Recommended supporting changes: one composite index `card(deck_id, due_date)` for the
  queue, and a way to know the user's local day for streaks/"due today" (store a
  `timezone` on `profile`, or pass the browser offset).
- Put the algorithm in a **pure, testable** `lib/sm2.ts`; do reviews through a
  `actions/study.ts` server action that mirrors the `actions/card.ts` patterns
  (Zod → `getClaims()` → RLS-scoped write → `{ success, data, error }`).

---

## 1. Current state (what already exists)

From `list_tables` on the dev DB and `20260709053905_create_card_tag_tables.sql`:

| Table | Exists? | Notes |
| --- | --- | --- |
| `card` | ✅ | All SM-2 columns present, RLS on (transitive via `deck`), 0 rows. |
| `deck` | ✅ | RLS on; `card.deck_id → deck.id` (cascade). |
| `tag` / `card_tag` | ✅ | Per-user tags; join table. |
| `profile` | ✅ | `id = auth.users.id`; `first_name`, `last_name`, `created_at`. No `timezone`. |
| `language` | ✅ | 183 ISO rows; deck language pair FKs. |
| **`study_session`** | ❌ | **Missing.** Needed for streak / recent-activity / stats. |

**`card` SR columns as built** (defaults make cards inert until now):

| Column | Type | Default | Meaning |
| --- | --- | --- | --- |
| `ease_factor` | `numeric` | `2.5` | SM-2 E-Factor (floor 1.3). |
| `interval_days` | `integer` | `0` | Days to next review (named to avoid the reserved word `interval`). |
| `repetitions` | `integer` | `0` | Consecutive successful reviews. |
| `due_date` | `timestamptz` | `now()` | Next review instant. **New card ⇒ already due.** |
| `last_reviewed_at` | `timestamptz` | `NULL` | Null ⇒ never reviewed (`status = new`). |
| `status` | `text` | `'new'` | `new` / `learning` / `mastered` (CHECK-constrained). Denormalized. |

**Why `status` being a stored column matters:** the deck-detail progress counts (feature
05) come from *one aggregated query grouped by `status`*. So the study engine must keep
`status` correct on every write, and the existing aggregation keeps working unchanged.

**Routing note:** `project-overview.md` lists `/decks/[id]/study`, but the app actually
namespaces the module under `/vocabulary` (feature 05 shipped `/vocabulary/decks/[deckId]`).
The study screen should therefore live at **`/vocabulary/decks/[deckId]/study`**.

---

## 2. The SM-2 algorithm mapped onto Fluent's columns

### 2.1 Quality score `q`

Flashcard mode self-rates on four buttons; Type/MC produce a binary result. Map both to
the classic SM-2 quality `q` (`project-overview.md`'s mapping):

| Input | `q` | Source mode |
| --- | --- | --- |
| **Again** | 0 | flashcard; Type/MC **wrong** |
| **Hard** | 3 | flashcard |
| **Good** | 4 | flashcard; Type/MC **correct** |
| **Easy** | 5 | flashcard |

> Decision to lock: Type/MC are binary, so they only ever emit `again(0)` or `good(4)`.
> "Hard"/"Easy" are flashcard-only. This keeps all three modes on one SM-2 queue.

### 2.2 Per-review update (pure function)

Recommended home: **`lib/sm2.ts`** — a pure function so it's unit-testable later without a
DB (the project has no test runner yet; keeping it pure means adding one is trivial).

```ts
// lib/sm2.ts  (PROPOSED — illustrative)
export const MASTERED_INTERVAL_DAYS = 21; // open question #4, locked below

export interface Sm2State {
  ease_factor: number;
  interval_days: number;
  repetitions: number;
}
export interface Sm2Review extends Sm2State {
  due_date: string;          // ISO
  last_reviewed_at: string;  // ISO
  status: "new" | "learning" | "mastered";
}

export function applySm2(prev: Sm2State, q: number, now: Date): Sm2Review {
  let { ease_factor, interval_days, repetitions } = prev;

  if (q < 3) {
    // Lapse: card returns tomorrow, streak of reps resets.
    repetitions = 0;
    interval_days = 1;
  } else {
    if (repetitions === 0) interval_days = 1;
    else if (repetitions === 1) interval_days = 6;
    else interval_days = Math.round(interval_days * ease_factor);
    repetitions += 1;
  }

  // E-Factor nudge, floored at 1.3 (applied every review, including lapses).
  ease_factor = Math.max(
    1.3,
    ease_factor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)),
  );

  const due = new Date(now.getTime() + interval_days * 86_400_000);

  const status =
    interval_days >= MASTERED_INTERVAL_DAYS && ease_factor >= 2.5
      ? "mastered"
      : "learning"; // any reviewed card is at least "learning"

  return {
    ease_factor,
    interval_days,
    repetitions,
    due_date: due.toISOString(),
    last_reviewed_at: now.toISOString(),
    status,
  };
}
```

- **Lapse path (`q < 3`)**: `repetitions → 0`, `interval_days → 1`, EF still nudged down,
  `status → learning` (a lapsed `mastered` card drops back to `learning`).
- **Advance path (`q ≥ 3`)**: interval grows `1 → 6 → round(interval × ease_factor)`,
  `repetitions++`.
- **`status` (open question #4 — locked):** `new` while `last_reviewed_at IS NULL`;
  `mastered` when `interval_days ≥ 21` **and** `ease_factor ≥ 2.5`; otherwise `learning`.
  Because `new` depends on never-reviewed, the pure function only ever returns
  `learning`/`mastered` (it always sets `last_reviewed_at`).

---

## 3. The "due" queue & "cards due today"

### 3.1 Due = `due_date <= now()`

`due_date` is `timestamptz` (an absolute instant), so due-ness is **timezone-independent** —
correct by construction. RLS on `card` already restricts SELECT to cards in decks the user
owns, so ownership needs no extra predicate.

**Per-deck study queue** (drive one session):

```ts
// RLS scopes to the caller's decks; no user_id filter needed.
const { data: due } = await supabase
  .from("card")
  .select("*")
  .eq("deck_id", deckId)
  .lte("due_date", new Date().toISOString())
  .order("due_date", { ascending: true })
  .limit(SESSION_SIZE);
```

**Dashboard "cards due today" (all decks)** — count only:

```ts
const { count } = await supabase
  .from("card")
  .select("id", { count: "exact", head: true })
  .lte("due_date", endOfUserLocalDayISO);
```

`.lte()` / `.order()` / `.limit()` and the `head+count` pattern are confirmed against
supabase-js v2.58.0 (Context7). Reads can also be done directly in a Server Component with
the server client per `coding-standards.md`; the study loop itself is interactive, so it
posts each answer through a Server Action (§5).

### 3.2 New cards

New cards are created with `due_date = now()`, so they surface in the queue immediately.
Optionally cap new-per-session (Anki-style) and/or order new cards after reviews; default
recommendation is to keep it simple: one `due_date <=` queue, `order by due_date asc`.

### 3.3 Index

Only `card_deck_id_idx (deck_id)` exists today. The per-deck queue filters `deck_id` **and**
ranges on `due_date`, so add:

```sql
create index if not exists card_deck_id_due_date_idx on public.card (deck_id, due_date);
```

(The cross-deck dashboard count is small-N per user and RLS-filtered; a dedicated
`(due_date)` index is optional.)

---

## 4. Answer matching (Type) & distractors (MC) — open questions #2, #3

### 4.1 Type-mode matching (open question #2 — locked)

Normalize both sides, then compare. Accept the translation **or** either synonym.

```ts
// lib/answer-match.ts (PROPOSED)
const norm = (s: string) =>
  s.trim().toLowerCase()
   .normalize("NFD").replace(/\p{Diacritic}/gu, "") // accent-insensitive
   .replace(/\s+/g, " ");                            // collapse whitespace

export function isCorrect(input: string, card: Card): boolean {
  const answers = [card.translation, card.synonym_1, card.synonym_2]
    .filter(Boolean).map((a) => norm(a!));
  return answers.includes(norm(input));
}
```

Rules locked: **trim**, **case-insensitive**, **accent-insensitive**, **whitespace
collapsed**, and **synonyms accepted**. (Note: Fluent's synonyms are target-language, but
Type prompts word→translation; if you later add a translation→word direction, accept `word`
there instead. For the default direction, accepting the two `synonym_*` is a small bonus and
harmless.)

### 4.2 MC distractors (open question #3 — locked)

Pull 3 distractor translations from **other cards in the same deck**, shuffle with the
correct one. Needs ≥ 4 cards in the deck.

- **Fallback when deck has < 4 cards:** disable the Multiple-choice start button (with a
  tooltip "Add at least 4 cards to use multiple choice"). Flashcard/Type still work.
- Cheap generation query (exclude the prompt card, random 3):
  `select translation from card where deck_id = X and id <> prompt order by random() limit 3`
  — fine at Fluent's deck sizes. RLS scopes it.

---

## 5. `study_session`, streak & timezone — open question #5

### 5.1 New table (the one required migration)

Matches the data model in `project-overview.md` and the mock shape in `lib/mock-data.ts`
(`deckId`, `mode`, `cardsReviewed`, `correctCount`, `studiedAt`):

```sql
-- PROPOSED migration: create study_session
create table if not exists public.study_session (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profile (id) on delete cascade,
  deck_id uuid not null references public.deck (id) on delete cascade,
  mode text not null check (mode in ('flashcard', 'type', 'multiple_choice')),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  cards_reviewed integer not null default 0,
  correct_count integer not null default 0
);

create index if not exists study_session_user_started_idx
  on public.study_session (user_id, started_at desc);

grant select, insert, update on public.study_session to authenticated;

alter table public.study_session enable row level security;

-- Direct owner check (mirrors deck/tag policies). INSERT/UPDATE also verify the
-- deck belongs to the user so a session can't be logged against a foreign deck.
create policy "Sessions are viewable by their owner" on public.study_session
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "Sessions are insertable by their owner" on public.study_session
  for insert to authenticated with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.deck
                where deck.id = study_session.deck_id
                  and deck.user_id = (select auth.uid()))
  );

create policy "Sessions are updatable by their owner" on public.study_session
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
```

Run `get_advisors(security)` after applying — a new table with RLS is exactly what the
linter checks.

**What to write:** one row per study session. Simplest is **insert on session start**, then
**update `cards_reviewed`/`correct_count`/`ended_at` on completion** (or accumulate client
side and insert once at the end — either is fine; the streak only needs a row's existence per
local day). Card SR state is written per answer (§2/§5.3); the session row is the aggregate.

### 5.2 Streak & "due today" timezone (locked)

- **SR due-ness** is `timestamptz`-based and needs no timezone handling.
- **Streak** ("consecutive days with ≥ 1 session") and **"due today"** both depend on the
  user's **local day boundary**. `started_at` is an absolute instant, so you must bucket it
  into local dates.
- **Recommendation:** add `timezone text` (IANA, e.g. `Europe/Berlin`) to `profile`, set at
  profile setup, default `'UTC'`. Compute day buckets in SQL with
  `(started_at at time zone profile.timezone)::date`. This keeps streak/"due today" correct
  server-side and avoids trusting a per-request offset. (Lighter alternative: pass the
  browser's IANA zone/offset from the client into the query — no schema change, but every
  caller must remember to send it.)
- **Streak computation:** distinct local session-dates, then count consecutive days ending
  today (or yesterday, to allow "today not studied yet"). Feasible as a small SQL window
  query or in TS over the distinct dates.

### 5.3 Server action shape

New `actions/study.ts`, following `actions/card.ts` conventions (Zod, `getClaims()`,
`{ success, data, error }`, `revalidatePath`):

- `reviewCard({ cardId, deckId, quality })` → fetch card (RLS), `applySm2()` in TS, `update`
  the row's SR columns + `updated_at`, return the new state. RLS guarantees ownership, so a
  foreign `cardId` updates nothing (mirrors `updateCard`'s `maybeSingle()` handling).
- `logStudySession({ deckId, mode, cardsReviewed, correctCount })` (or start/complete pair) →
  insert/update the `study_session` row; `revalidatePath("/vocabulary")` and the dashboard.
- Keep `applySm2` and `isCorrect` **pure** in `lib/` so the actions stay thin.

---

## 6. What a migration must add vs. what already exists

| Change | Needed? | Detail |
| --- | --- | --- |
| `card` SR columns | ✅ already there | No change — algorithm writes existing columns. |
| `study_session` table + RLS + index | ➕ **add** | §5.1. The one hard requirement. |
| `card(deck_id, due_date)` index | ➕ add (recommended) | §3.3, speeds the queue. |
| `profile.timezone` | ➕ add (recommended) | §5.2, for streak/"due today"; or handle client-side. |
| Card SR reset on CSV import / manual add | ✅ already inert | Defaults create cards "due now, status new". |

Everything else (modes UI, `lib/sm2.ts`, `lib/answer-match.ts`, `actions/study.ts`, the
`/vocabulary/decks/[deckId]/study` route, swapping the dashboard off `mock-data.ts`) is
application code for the build step, not schema.

---

## 7. Open questions — resolved

| # | Question | Locked answer |
| --- | --- | --- |
| 2 | Type-mode matching | Trim + case-insensitive + accent-insensitive + whitespace-collapsed; accept translation or either synonym. (§4.1) |
| 3 | MC distractors | 3 random same-deck translations; require ≥ 4 cards, else disable MC. (§4.2) |
| 4 | "Mastered" threshold | `interval_days ≥ 21` **and** `ease_factor ≥ 2.5`; `new` while never reviewed. (§2.2) |
| 5 | Streak timezone | Bucket `started_at` into the user's local date; store IANA `profile.timezone` (default UTC). (§5.2) |

## 8. Suggested build order

1. Migration: `study_session` (+ RLS + index); add `card(deck_id, due_date)` index; optional `profile.timezone`. Run `get_advisors`.
2. `lib/sm2.ts` (`applySm2`) + `lib/answer-match.ts` (`isCorrect`) — pure.
3. `actions/study.ts` — `reviewCard`, `logStudySession`.
4. `/vocabulary/decks/[deckId]/study` route + the three mode UIs (flashcard flip, type input, MC options) + queue fetch.
5. Wire the dashboard (streak, due-today, recent activity) to real `study_session`/`card` data, retiring `lib/mock-data.ts`.
