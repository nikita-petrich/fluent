-- Card, tag, and card_tag tables: the vocabulary-module content that lives
-- inside a deck. A card belongs to exactly one deck (cascade on deck delete)
-- and carries its spaced-repetition (SM-2) state inline, defaulted inert for
-- now — nothing schedules until the study engine (step 4). Tags are per-user
-- and linked to cards through the card_tag join table. Names are snake_case.

-- ── card ─────────────────────────────────────────────────────────────────────
create table if not exists public.card (
  id uuid primary key default gen_random_uuid(),
  deck_id uuid not null references public.deck (id) on delete cascade,
  -- Content: only `word` and `translation` are required. Synonyms and the three
  -- example pairs are optional (nullable) — blanks are stored as NULL, never ''.
  -- The non-empty CHECKs still apply to any provided value (a NULL passes them).
  word text not null check (char_length(trim(word)) > 0),
  translation text not null check (char_length(trim(translation)) > 0),
  synonym_1 text check (char_length(trim(synonym_1)) > 0),
  synonym_2 text check (char_length(trim(synonym_2)) > 0),
  example_1 text check (char_length(trim(example_1)) > 0),
  example_1_translation text check (char_length(trim(example_1_translation)) > 0),
  example_2 text check (char_length(trim(example_2)) > 0),
  example_2_translation text check (char_length(trim(example_2_translation)) > 0),
  example_3 text check (char_length(trim(example_3)) > 0),
  example_3_translation text check (char_length(trim(example_3_translation)) > 0),
  -- Spaced-repetition (SM-2) state, inert until the study engine lands.
  -- `interval_days` is named for its unit (and avoids the reserved word
  -- `interval`).
  ease_factor numeric not null default 2.5,
  interval_days integer not null default 0,
  repetitions integer not null default 0,
  due_date timestamptz not null default now(),
  last_reviewed_at timestamptz,
  status text not null default 'new' check (status in ('new', 'learning', 'mastered')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Cards are listed and aggregated by deck, so index the FK.
create index if not exists card_deck_id_idx on public.card (deck_id);

-- Per-deck, case-insensitive uniqueness on the trimmed word: a deck can't hold
-- the same word twice regardless of casing/whitespace. The CSV importer (step 3)
-- relies on this same rule for duplicate skipping.
create unique index if not exists card_deck_id_word_key
  on public.card (deck_id, lower(trim(word)));

-- Table privileges: authenticated users may read/write/remove rows; RLS below
-- restricts them to cards in decks they own. anon gets nothing.
grant select, insert, update, delete on public.card to authenticated;

-- RLS: cards are owned transitively through their deck. Every policy re-checks
-- deck ownership so a user can never touch cards in someone else's deck.
-- `(select auth.uid())` is wrapped in a subselect so the planner evaluates it
-- once per statement instead of per row.
alter table public.card enable row level security;

create policy "Cards are viewable by their deck owner"
  on public.card
  for select
  to authenticated
  using (
    exists (
      select 1 from public.deck
      where deck.id = card.deck_id and deck.user_id = (select auth.uid())
    )
  );

create policy "Cards are insertable by their deck owner"
  on public.card
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.deck
      where deck.id = card.deck_id and deck.user_id = (select auth.uid())
    )
  );

-- UPDATE needs both USING (which rows) and WITH CHECK (the resulting row) so a
-- card can't be moved into a deck the caller doesn't own.
create policy "Cards are updatable by their deck owner"
  on public.card
  for update
  to authenticated
  using (
    exists (
      select 1 from public.deck
      where deck.id = card.deck_id and deck.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.deck
      where deck.id = card.deck_id and deck.user_id = (select auth.uid())
    )
  );

create policy "Cards are deletable by their deck owner"
  on public.card
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.deck
      where deck.id = card.deck_id and deck.user_id = (select auth.uid())
    )
  );

-- ── tag ──────────────────────────────────────────────────────────────────────
-- Tags are per user (scoped by user_id) so the same name never collides across
-- accounts. Cards link to tags through card_tag (many-to-many).
create table if not exists public.tag (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profile (id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0 and char_length(name) <= 50),
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create index if not exists tag_user_id_idx on public.tag (user_id);

grant select, insert, update, delete on public.tag to authenticated;

-- RLS: direct owner check on user_id.
alter table public.tag enable row level security;

create policy "Tags are viewable by their owner"
  on public.tag
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Tags are insertable by their owner"
  on public.tag
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Tags are updatable by their owner"
  on public.tag
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Tags are deletable by their owner"
  on public.tag
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ── card_tag ─────────────────────────────────────────────────────────────────
-- Join table linking cards to tags (many-to-many). Composite PK prevents
-- duplicate links; both FKs cascade so links vanish with their card or tag.
create table if not exists public.card_tag (
  card_id uuid not null references public.card (id) on delete cascade,
  tag_id uuid not null references public.tag (id) on delete cascade,
  primary key (card_id, tag_id)
);

-- The PK already indexes (card_id, tag_id); add the reverse for tag-first
-- lookups ("cards with this tag", used by the step-4 filter).
create index if not exists card_tag_tag_id_idx on public.card_tag (tag_id);

grant select, insert, delete on public.card_tag to authenticated;

-- RLS: owned transitively through card -> deck. Join tables are easy to leave
-- open, so every policy re-checks deck ownership.
alter table public.card_tag enable row level security;

create policy "Card tags are viewable by the deck owner"
  on public.card_tag
  for select
  to authenticated
  using (
    exists (
      select 1 from public.card
      join public.deck on deck.id = card.deck_id
      where card.id = card_tag.card_id and deck.user_id = (select auth.uid())
    )
  );

create policy "Card tags are insertable by the deck owner"
  on public.card_tag
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.card
      join public.deck on deck.id = card.deck_id
      where card.id = card_tag.card_id and deck.user_id = (select auth.uid())
    )
  );

create policy "Card tags are deletable by the deck owner"
  on public.card_tag
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.card
      join public.deck on deck.id = card.deck_id
      where card.id = card_tag.card_id and deck.user_id = (select auth.uid())
    )
  );
