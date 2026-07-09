# Deck Detail & Manual Cards

> **Vocabulary build — step 2 of 4.** Depends on `04-deck-creation.md`
> (the `deck` table and deck grid must exist).

## Goal

Give every deck a **detail page** at `/vocabulary/decks/[deckId]` and let
users **add, edit, and delete cards manually**. This step introduces the
remaining vocabulary storage: the **`card` table** (with SM-2 state columns
defaulted for future use) plus **`tag` / `card_tag`** so tags are captured
from day one (the tag *filter UI* comes in step 4). Deck progress counts on
the `/vocabulary` grid become real.

## Decisions locked in this spec

- **Card uniqueness is per deck and case-insensitive**: unique index on
  `(deck_id, lower(word))` (trimmed). This is the same rule the CSV importer
  (step 3) will rely on for duplicate skipping.
- **SR state lives on the card** with inert defaults: `ease_factor 2.5`,
  `interval_days 0`, `repetitions 0`, `due_date now()`, `status 'new'`. The
  column is named **`interval_days`** (not `interval` — reserved word, and
  the unit belongs in the name).
- **Add/edit card uses a Sheet** (side panel, already installed) — 11 fields
  is too much for a Dialog, and a Sheet keeps the card list in context.
- **All card content fields are required** (word, translation, 2 synonyms,
  3 example pairs), matching the strict overview spec; only **tags are
  optional** (comma-separated input).

## Requirements

### Data / schema

One migration (consult the vendored `supabase` /
`supabase-postgres-best-practices` skills):

- **`card`**: `id` uuid PK; `deck_id` FK → `deck(id)` `on delete cascade`,
  indexed; content columns `word`, `translation`, `synonym_1`, `synonym_2`,
  `example_1`, `example_1_translation`, `example_2`,
  `example_2_translation`, `example_3`, `example_3_translation` — all text,
  not null, non-empty (trimmed) checks; SR columns `ease_factor` (numeric,
  default 2.5), `interval_days` (int, default 0), `repetitions` (int,
  default 0), `due_date` (timestamptz, default `now()`),
  `last_reviewed_at` (timestamptz, nullable), `status` (text, default
  `'new'`, CHECK in `new | learning | mastered`); `created_at` /
  `updated_at`. Unique index `(deck_id, lower(word))`.
- **`tag`**: `id` uuid PK; `user_id` FK → `profile(id)` `on delete cascade`,
  indexed; `name` text not null; unique `(user_id, name)` (per-user scoping
  per the overview data model).
- **`card_tag`**: composite PK `(card_id, tag_id)`, both FKs
  `on delete cascade`.
- **RLS on all three** (join tables are easy to leave open — overview →
  Security):
  - `card`: owned **transitively** — every policy checks
    `exists (select 1 from deck where deck.id = card.deck_id and deck.user_id = (select auth.uid()))`.
  - `tag`: direct owner check on `user_id`.
  - `card_tag`: transitively via `card → deck`.
  - INSERT policies `WITH CHECK`, UPDATE both `USING` and `WITH CHECK`;
    grants to `authenticated` per precedent.
- Hand-written types: `types/card.ts`, `types/tag.ts`.

### Deck detail page (`/vocabulary/decks/[deckId]`)

- Server component; fetch the deck via the server client — if RLS returns no
  row (not found / not owner), call `notFound()`.
- Header: deck name, language-pair badge, description, progress badges, and
  actions — **Add card** (opens the Sheet) plus the deck **Edit / Delete**
  menu (reuse the step-1 dialog/confirm; delete navigates back to
  `/vocabulary`).
- **Card list** as a shadcn Table: word, translation, status badge, tags as
  badges, and a per-row actions menu (Edit / Delete). No search, filter, or
  pagination yet — that's step 4.
- **Empty state** for a deck with no cards: CTA to add the first card
  (mention CSV import is coming; the import button itself lands in step 3).
- **Breadcrumb** in the app header must show the **deck name**, not the raw
  UUID segment — extend the route-derived breadcrumb mechanism in
  `components/app/app-header.tsx` as needed.

### Manual card flows

- **Add/edit Sheet** (client component): all 10 content fields (required) +
  optional **tags** input (comma-separated; split, trim, dedupe,
  lowercase-compare). Zod validation client-side and in the action.
- **Server Actions** in `actions/card.ts`: `createCard`, `updateCard`,
  `deleteCard` — `{ success, data, error }`, `revalidatePath`, sonner
  toasts. Tag handling: upsert `tag` rows for the user, sync `card_tag`
  links (remove links dropped during edit).
- Duplicate word in the same deck → friendly field error (surface the unique
  violation as validation feedback, not a raw DB error).
- **Delete card** behind an AlertDialog confirmation.

### Vocabulary grid becomes fully real

- `/vocabulary` deck cards now show **real new/learning/mastered counts and
  totals** — computed in a **single aggregated query** across the user's
  decks (no per-deck N+1).
- Deck cards **link to the detail page**; keep hover states.
- Step 1's delete-deck confirmation copy can now include the real card count.

### Conventions / acceptance

- Server components by default, `"use client"` only for Sheet/menus/forms;
  strict TS; shadcn via CLI only; `npm run build` passes; lint clean.
- Verified in the browser: add card → appears in list and counts update;
  edit + delete card work; duplicate word rejected with a friendly error;
  tags round-trip through add → edit; foreign deck id → 404.

## Out of scope

- **CSV import** — step 3 (`06-csv-import.md`).
- **Tag filter UI, search, pagination** — step 4
  (`07-card-browsing-tag-filter.md`). Tags are only *stored and displayed*
  here.
- Any SM-2 behavior: the SR columns are written with defaults only; no
  scheduling, no study modes, no due-date logic.
- Dashboard rewiring — it still reads mock data until its own feature.
