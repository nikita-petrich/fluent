# Profile

## Goal

Replace the mock user with the **real logged-in user** and let people **edit
their profile data on the profile page**. Today both `/profile` and the sidebar
account block render `mockUser` from `lib/mock-data.ts`; this feature wires them
to the authenticated Supabase user instead.

Because this is the first feature to persist per-user data, it also introduces
the **`profile` table** (1:1 with `auth.users`, per the data model in
`context/project-overview.md`) with **RLS**. Editable fields are first name and
last name. **Email stays read-only** — it lives in `auth.users`, not the profile
row, and changing it is a separate auth flow. Avatars are **initials-only** (no
profile picture in this feature).

## Requirements

### Data / schema

- Create the `profile` table via **migration** (schema via migrations only — see
  `coding-standards.md` → Database):
  - `id` — PK, equals / FK to `auth.users.id`, `on delete cascade`.
  - `first_name`, `last_name`, `created_at`.
  - Follows the `PROFILE` entity in `context/project-overview.md` (minus the
    avatar column — deferred, see Out of scope).
- **Enable RLS** with owner-only policies (`(select auth.uid()) = id`) for
  `select`, `insert`, and `update`; the UPDATE policy needs both `USING` and
  `WITH CHECK`. `TO authenticated` alone is not authorization. Consult the
  vendored `supabase` and `supabase-postgres-best-practices` skills.
- **Profile-row creation:** a `security definer` trigger on `auth.users` insert
  creates the row (plus a one-time backfill for existing users); the save action
  also **upserts** so a user without a row still works. Relates to
  `/profile/setup` gating (overview open question #8).
- Add a `Profile` / `UserProfile` type under `types/` (hand-written for now —
  there's no Supabase CLI in the environment to `gen types`) to replace reliance
  on `MockUser`.
- **Column naming (locked):** snake_case (`first_name`, `last_name`) — the
  Postgres/Supabase standard, consistent with `coding-standards.md`. The
  data-model diagram's camelCase is conceptual only.

### Profile page (`/profile`)

- Convert the page to read the **current user** via the server Supabase client
  (`lib/supabase/server.ts`): `id` + `email` from the auth claims, and
  `first_name` / `last_name` from the `profile` row. Drop the `mockUser` import.
  (The route is already proxy-gated, so a session exists, but still resolve the
  user defensively.)
- Display the real name and **email (read-only)**, with an initials-only avatar
  badge.
- Add an **edit form** (client component composed from shadcn primitives — Input,
  Label, Button) to update first name and last name.
- Submit through a **Server Action**: validate input with **Zod**, return the
  `{ success, data, error }` shape, revalidate, and surface success/error via
  **toast** (add the shadcn sonner primitive via the CLI if it isn't installed).
- Handle the **no-profile-row-yet** case gracefully (e.g. derive a display name
  from the email, present empty but editable fields).

### Sidebar account block

- The sidebar shows `mockUser` too: `app/(app)/layout.tsx` (a server component)
  should fetch the user/profile **once** and pass it down to `AppSidebar` →
  `NavUser`, replacing the direct `mockUser` import in
  `components/app/app-sidebar.tsx`.
- Update `NavUser`'s prop type from `MockUser` to the real `UserProfile` type;
  keep its existing log-out behavior unchanged.

### Conventions / acceptance

- Server Actions for the mutation, server client for reads, Zod for validation —
  per `coding-standards.md`.
- shadcn/ui (new-york, neutral) primitives via the **shadcn CLI**, no custom
  theme; light default with the existing `ThemeSwitcher`.
- TypeScript strict, no `any`; functional components; server components by default
  with `"use client"` only where interactivity is needed.
- `npm run build` passes; new source lints clean.

## Out of scope

- **Avatar / profile picture** — removed from this feature. Avatars render as
  initials only; uploads (a Supabase Storage bucket + Storage RLS, overview open
  question #7) are a separate future change.
- The `/profile/setup` onboarding flow and its mandatory-vs-skippable gating
  (open question #8) — only the profile-row creation strategy is touched here.
- **Email and password changes** — handled by the existing `app/auth/*` flows.
- Migrating the **dashboard / vocabulary** pages off their mock study data
  (`mockDecks`, `mockStudySessions`, stats) — those are separate features. Only
  the user-identity mock (`mockUser`) is replaced here.
