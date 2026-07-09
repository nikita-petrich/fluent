-- Deck table: the first vocabulary-module content table. A deck is scoped to
-- one language pair (chosen at creation) and owned by exactly one user. Cards
-- land in step 2 and will reference this table. Column names are snake_case
-- (Postgres standard).

create table if not exists public.deck (
  id uuid primary key default gen_random_uuid(),
  -- Owned via the profile row (1:1 with auth.users), so a deleted account
  -- cascades: auth.users → profile → deck.
  user_id uuid not null references public.profile (id) on delete cascade,
  name text not null check (
    char_length(trim(name)) > 0 and char_length(name) <= 100
  ),
  source_language text not null check (
    char_length(trim(source_language)) > 0 and char_length(source_language) <= 50
  ),
  target_language text not null check (
    char_length(trim(target_language)) > 0 and char_length(target_language) <= 50
  ),
  description text check (char_length(description) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Decks are almost always queried by owner ("my decks"), so index user_id.
create index if not exists deck_user_id_idx on public.deck (user_id);

-- Table-level privileges: authenticated users may read/write/remove rows; RLS
-- below restricts them to their own. Delete is granted here (unlike profile,
-- whose rows only disappear via cascade) because users delete their own decks.
-- anon gets nothing.
grant select, insert, update, delete on public.deck to authenticated;

-- Row Level Security: owner-only access. `to authenticated` is authentication,
-- not authorization, so every policy pairs it with an ownership predicate.
-- `(select auth.uid())` is wrapped in a subselect so the planner caches it once
-- per statement instead of re-evaluating per row.
alter table public.deck enable row level security;

create policy "Decks are viewable by their owner"
  on public.deck
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Decks are insertable by their owner"
  on public.deck
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

-- UPDATE needs both USING (which rows can be updated) and WITH CHECK (what the
-- new row may contain) so a user cannot reassign a deck to someone else.
create policy "Decks are updatable by their owner"
  on public.deck
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Decks are deletable by their owner"
  on public.deck
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
