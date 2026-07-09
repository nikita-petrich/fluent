-- Language reference table: the canonical set of languages a deck's source /
-- target may reference (ISO 639-1 two-letter codes + English names). This is
-- shared, admin-curated reference data — not user-owned — so it is world-readable
-- to signed-in users and only written via the seed (see supabase/seed.sql, run
-- with `npm run db:seed`). Kept out of the migration so schema and reference data
-- evolve independently.

create table if not exists public.language (
  code text primary key check (char_length(code) between 2 and 8),
  name text not null unique check (char_length(trim(name)) > 0)
);

-- Read-only to authenticated users; no insert/update/delete grants (seed only).
grant select on public.language to authenticated;

alter table public.language enable row level security;

-- Reference data is not owner-scoped: every signed-in user may read the whole
-- list to populate the language pickers.
create policy "Languages are readable by authenticated users"
  on public.language
  for select
  to authenticated
  using (true);

-- A deck's source/target reference the language table by code. The deck columns
-- (unchanged names) hold the ISO code; the app resolves code -> name for display.
alter table public.deck
  add constraint deck_source_language_fkey
    foreign key (source_language) references public.language (code),
  add constraint deck_target_language_fkey
    foreign key (target_language) references public.language (code);
