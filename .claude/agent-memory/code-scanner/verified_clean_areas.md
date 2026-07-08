---
name: verified-clean-areas
description: Areas of the Fluent codebase confirmed clean/well-implemented as of 2026-07-08 — prioritize scanning newer/changed code over re-auditing these from scratch
metadata:
  type: project
---

Full-codebase scan on 2026-07-08 (post "Profile" feature merge, commit `1ed2eb9`) found these areas solid, matching CLAUDE.md/coding-standards.md exactly. Re-verify only if the underlying files have changed since:

- **Supabase client factories** (`lib/supabase/client.ts`, `server.ts`, `proxy.ts`) — each used only in its correct context everywhere they're consumed (browser client only in `"use client"` files, server client only in server components/actions/route handlers). No cross-request caching/sharing observed.
- **`proxy.ts` + `lib/supabase/proxy.ts`** — load-bearing ordering (createServerClient → getClaims → return supabaseResponse untouched) intact and un-touched. Auth gating matches documented behavior.
- **`supabase/migrations/20260706120326_create_profile_table.sql`** — exemplary RLS: enabled, owner-predicate policies for SELECT/INSERT/UPDATE, UPDATE has both USING+WITH CHECK, SECURITY DEFINER trigger with `search_path = ''` and schema-qualified identifiers, idempotent `on conflict` backfill, minimal grants (no delete, nothing for anon). Use this file as the reference pattern for future migrations (e.g. the planned `vocab_*` tables in `context/features/04-vocabulary-schema.md`).
- **`actions/profile.ts`** — textbook Server Action: Zod validation, `{success, data, error}` return shape, try/catch, resolves identity from verified `auth.getClaims()` (not `user_metadata`), scoped revalidatePath calls.
- No `any` types, no `console.log`, no `dangerouslySetInnerHTML`, no raw/interpolated SQL anywhere in active app code.
- `app/globals.css` — correct Tailwind v4 CSS-first setup (no `tailwind.config.ts`, proper `@theme`/`@layer base` token split, v4 renames like `leading-tight!` used correctly).
- Suspense boundaries correctly wrap every per-request/auth-aware read under `cacheComponents` (`AppSidebarSection`, `LandingAuthButton`, auth/error's `ErrorContent`).

See also [[starter-template-dead-code]] for the one notable gap in an otherwise clean codebase, and [[destructive-color-pattern]] for a recurring minor styling inconsistency.
