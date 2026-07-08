-- Profile table: 1:1 with auth.users, holds the editable identity fields for
-- the Vocabulary module. Email/password stay in auth.users and are never
-- duplicated here. Column names are snake_case (Postgres standard).

create table if not exists public.profile (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text,
  last_name text,
  created_at timestamptz not null default now()
);

-- Table-level privileges: authenticated users may read/write rows; RLS below
-- restricts them to their own row. No delete grant — rows are removed via the
-- on-delete-cascade from auth.users. anon gets nothing.
grant select, insert, update on public.profile to authenticated;

-- Row Level Security: owner-only access. `to authenticated` is authentication,
-- not authorization, so every policy pairs it with an ownership predicate.
alter table public.profile enable row level security;

create policy "Profiles are viewable by their owner"
  on public.profile
  for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Profiles are insertable by their owner"
  on public.profile
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

-- UPDATE needs both USING (which rows can be updated) and WITH CHECK (what the
-- new row may contain) so a user cannot reassign their row's id to someone else.
create policy "Profiles are updatable by their owner"
  on public.profile
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Auto-create a profile row whenever a new auth user signs up. SECURITY DEFINER
-- so it can insert past RLS during signup; search_path is pinned to '' and every
-- identifier is schema-qualified per Supabase security guidance. Names are
-- profile-specific (not the generic handle_new_user/on_auth_user_created) so this
-- never clobbers another app's signup hook if the database is shared.
create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profile (id)
  values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created_create_profile
  after insert on auth.users
  for each row
  execute function public.create_profile_for_new_user();

-- One-time backfill: create rows for users that already existed before this
-- trigger. Idempotent via on conflict.
insert into public.profile (id)
select id from auth.users
on conflict (id) do nothing;
