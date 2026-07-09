# Deck Creation

> **Vocabulary build — step 1 of 4.** The vocabulary page is built in four
> focused steps, one feature branch each:
> 1. **Deck creation** (this spec) — real `deck` table, deck grid, create/edit/delete.
> 2. Deck detail & manual cards — `05-deck-detail-manual-cards.md`
> 3. CSV import — `06-csv-import.md`
> 4. Card browsing & tag filter — `07-card-browsing-tag-filter.md`

## Goal

Turn the `/vocabulary` placeholder into the real deck hub: introduce the
**`deck` table** (first vocabulary-module table, with RLS) and replace
`mockDecks` on `/vocabulary` with the authenticated user's decks. Users can
**create, edit, and delete decks**; each deck is scoped to **one language
pair** chosen at creation (per `context/project-overview.md` → Decks).

Cards do not exist yet — deck progress counts render as zeros until step 2.

## Decisions locked in this spec

- **Routes are namespaced under the module** (overview open question #9):
  deck routes live under `/vocabulary/...` (deck detail will be
  `/vocabulary/decks/[deckId]` in step 2), not the overview's un-namespaced
  `/decks/*`. Matches the existing `(app)` shell and keeps future modules
  collision-free.
- **Table names are unprefixed** (`deck`, later `card`, `tag`, `card_tag`) —
  matches the overview's ER diagram; revisit only if a future module needs
  competing names.
- **Create/edit deck is a Dialog on `/vocabulary`**, not a dedicated
  `/decks/new` page — the form is 4 fields; a dialog keeps the flow on the
  grid.
- **Languages are free-text inputs** for v1 (no fixed language list /
  combobox). Source and target must differ (case-insensitive compare).

## Requirements

### Data / schema

- Create the `deck` table via **migration** (`npm run db:migrate:new`, then
  `db:migrate`; schema via migrations only — consult the vendored `supabase`
  and `supabase-postgres-best-practices` skills):
  - `id` — uuid PK, `gen_random_uuid()`.
  - `user_id` — uuid, not null, FK → `public.profile(id)` `on delete cascade`
    (cascades transitively from `auth.users` deletion via `profile`).
  - `name` — text, not null, non-empty (trimmed) check, sensible max length.
  - `source_language`, `target_language` — text, not null, non-empty.
  - `description` — text, nullable.
  - `created_at`, `updated_at` — timestamptz, default `now()` (`updated_at`
    maintained by the update action; no trigger needed yet).
  - Index on `user_id`.
- **Enable RLS** with owner-only policies for `select` / `insert` / `update` /
  `delete` using `(select auth.uid()) = user_id`; INSERT needs `WITH CHECK`,
  UPDATE needs both `USING` and `WITH CHECK`. Add the `grant … to
  authenticated` per the `profile` migration precedent.
- Add hand-written `Deck` types under `types/deck.ts` (no CLI `gen types` in
  this environment), snake_case columns per the locked naming convention.

### Vocabulary page (`/vocabulary`)

- Replace the `mockDecks` import with a real query via the **server Supabase
  client** (`lib/supabase/server.ts`), ordered by `created_at` desc. Keep the
  existing responsive grid (1 / 2 / 3 columns).
- Deck card keeps its current shape: name, `source → target` language badge,
  description, and the new/learning/mastered badge row — **counts render 0**
  until the `card` table lands in step 2 (footer: "0 cards total"). Cards are
  **not links yet**; navigation to deck detail arrives in step 2.
- Add a **"New deck" button** in the page header row.
- Each deck card gets a **kebab menu** (shadcn DropdownMenu, already
  installed) with **Edit** and **Delete**.
- **Empty state** when the user has no decks: centered card with a short
  pitch and a "Create your first deck" button opening the same dialog.

### Create / edit / delete flows

- **Create + edit share one Dialog form** (client component): name (required),
  source language (required), target language (required, ≠ source),
  description (optional, Textarea). Edit opens prefilled; all fields remain
  editable.
- Add missing shadcn primitives **via the CLI only**: `dialog`,
  `alert-dialog`, `textarea` (plus any other needed primitive).
- **Server Actions** in `actions/deck.ts`: `createDeck`, `updateDeck`,
  `deleteDeck` — Zod validation, `{ success, data, error }` return shape,
  `revalidatePath`, success/error via sonner **toasts** (per
  `coding-standards.md` and the `actions/profile.ts` precedent).
- **Delete** requires an AlertDialog confirmation; copy warns the deck's
  cards will be deleted too (cascade becomes real in step 2).

### Conventions / acceptance

- Server components by default; `"use client"` only for the dialog/menu
  interactivity. TypeScript strict, no `any`.
- shadcn/ui (new-york, neutral) as-is, no custom theme; custom CSS layout-only.
- `npm run build` passes; new source lints clean.
- Verified in the browser: create → appears in grid; edit → updates; delete →
  confirm → gone; empty state renders for a fresh account.

## Out of scope

- **Deck detail page, cards, and real progress counts** — step 2.
- **CSV import** — step 3. **Tag filtering** — step 4.
- Study modes, SM-2, study sessions, and dashboard rewiring — later features.
  The dashboard still reads `mockDecks` / mock stats; **do not remove
  `mockDecks` from `lib/mock-data.ts`** while the dashboard depends on it —
  only the vocabulary page switches to real data here.
