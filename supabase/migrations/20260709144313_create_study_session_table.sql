-- study_session: one row per study run of a deck, logged so the dashboard
-- (streak, due-today, recent activity — step 3) has real data to read later.
-- The study engine (this step) is what *writes* these rows and starts writing
-- the card table's previously inert SM-2 columns. Names are snake_case.
--
-- Owned directly by user_id (the deck is denormalized in for per-deck reads and
-- to avoid a join on every dashboard query). Both FKs cascade so a session
-- vanishes with its user or deck.
create table if not exists public.study_session (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profile (id) on delete cascade,
  deck_id uuid not null references public.deck (id) on delete cascade,
  -- The learning mode this session ran in. `type` and `multiple_choice` arrive
  -- in step 2; sessions are mode-tagged now so nothing needs backfilling later.
  mode text not null check (mode in ('flashcard', 'type', 'multiple_choice')),
  started_at timestamptz not null default now(),
  -- Null until the session is ended (endStudySession sets it).
  ended_at timestamptz,
  cards_reviewed integer not null default 0,
  correct_count integer not null default 0,
  created_at timestamptz not null default now()
);

-- Sessions are aggregated per deck (deck progress) and per user over time
-- (streak / recent activity). Index both access paths.
create index if not exists study_session_deck_id_idx
  on public.study_session (deck_id);
create index if not exists study_session_user_id_started_at_idx
  on public.study_session (user_id, started_at);

-- authenticated users may create sessions and update their own counters; RLS
-- below restricts every row to its owner. No delete grant — sessions are an
-- append-only activity log. anon gets nothing.
grant select, insert, update on public.study_session to authenticated;

-- RLS: direct owner check on user_id. `(select auth.uid())` is wrapped in a
-- subselect so the planner evaluates it once per statement, not per row.
alter table public.study_session enable row level security;

create policy "Study sessions are viewable by their owner"
  on public.study_session
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Study sessions are insertable by their owner"
  on public.study_session
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

-- UPDATE needs both USING (which rows) and WITH CHECK (the resulting row) so a
-- session can't be reassigned to another user.
create policy "Study sessions are updatable by their owner"
  on public.study_session
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
