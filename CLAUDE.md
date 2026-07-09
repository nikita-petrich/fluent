# Project

Fluent is a personalized vocabulary learning app. Users build their own
decks (scoped to one language pair, chosen at deck creation) and study them
with spaced repetition across three modes: flashcard, type, and multiple choice.

Each card holds a word, its direct translation, two synonyms, and three example
sentences (each with a translation). Cards are added manually or bulk-imported
via a strict-format CSV. A dashboard shows streak, cards due today, and progress
per deck.


## Context files

Read the following to get the full context of the project:

- @context/project-overview.md
- @context/coding-standards.md
- @context/ai-interaction.md
- @context/current-feature.md


## Commands

```bash
npm run dev      # Start dev server at localhost:3000
npm run build    # Production build
npm run start    # Serve production build
npm run lint     # ESLint (next/core-web-vitals + next/typescript)

npm test          # Vitest — run the unit suite once
npm run test:watch    # Vitest watch mode
npm run test:coverage # Vitest with a v8 coverage report
```

**Unit tests** (Vitest, node environment) cover **server actions (`actions/*.ts`) and
utilities (`lib/*.ts`) only — not React components**; browser/e2e verification is still
manual. Tests are `*.test.ts` co-located with the code and are **excluded from `next build`
and `eslint`**, so they don't gate the build. Pure logic that needs testing is extracted
out of `"use server"` files into plain `lib/` modules (e.g. `lib/csv.ts`, `lib/schemas/*.ts`),
since a `"use server"` file may only export async functions; action flows are tested with
Supabase + `next/cache` mocked (`tests/helpers/supabase-mock.ts`). There is still **no
typecheck script**; `npm run build` is what surfaces type errors (tsconfig has `noEmit`).

Requires `.env` (or `.env.local`) with:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — note the **publishable** key naming, not `NEXT_PUBLIC_SUPABASE_ANON_KEY`. A legacy anon key value still works under this variable name. Both clients and `lib/utils.ts:hasEnvVars` read this exact name.

## Architecture

### Supabase clients — pick the right one for the context
There are three factory functions, and using the wrong one breaks auth. Never share a client across requests (the project targets Fluid compute) — always call the factory inside the function that needs it:

- `lib/supabase/client.ts` → `createClient()` — **browser / Client Components** (`"use client"`). Synchronous.
- `lib/supabase/server.ts` → `createClient()` — **Server Components, Route Handlers, Server Actions.** Async (awaits `cookies()`). Its `setAll` swallows errors thrown from Server Components by design — session refresh is handled by the proxy instead.
- `lib/supabase/proxy.ts` → `updateSession()` — runs in the proxy (see below) to refresh the session cookie on every request.

### Proxy (not middleware)
This project uses Next.js's newer **Proxy** convention: the entry file is `proxy.ts` at the repo root exporting a `proxy()` function (the rename of `middleware.ts`/`middleware()`). Do not create a `middleware.ts` — extend `proxy.ts` and `lib/supabase/proxy.ts` instead.

`updateSession()` contains load-bearing ordering constraints copied from the Supabase template — preserve them when editing:
- Do not insert code between `createServerClient(...)` and `supabase.auth.getClaims()`.
- Do not remove the `getClaims()` call (it refreshes the session; removing it logs users out at random).
- Return the `supabaseResponse` object as-is; if you build a new response, copy its cookies over.

Auth gating also lives here: any path that is not `/`, `/login*`, or `/auth/*` redirects unauthenticated users to `/auth/login`. The `config.matcher` excludes static assets and images.

### Routing & auth flow
- `app/auth/*` — full password-auth UI (login, sign-up, sign-up-success, forgot-password, update-password, error). Forms are Client Components (`components/*-form.tsx`) that call the browser client directly.
- `app/auth/confirm/route.ts` — email OTP verification handler; calls `verifyOtp` then redirects to `next` or `/`.
- `app/protected/*` — gated area; `layout.tsx` renders nav/footer and reads the session.

### UI conventions
- shadcn/ui, **new-york** style, base color neutral, Lucide icons. Primitives live in `components/ui/`; add new ones with the shadcn CLI rather than hand-writing.
- Compose class names with `cn()` from `lib/utils.ts` (clsx + tailwind-merge).
- Theming via `next-themes` (`ThemeProvider` in `app/layout.tsx`, system default).
- Import alias `@/*` maps to the repo root (e.g. `@/components/ui/button`, `@/lib/supabase/server`).

### Next.js config note
`next.config.ts` sets `cacheComponents: true` (a canary feature). Be deliberate about caching/dynamic boundaries; data that must be per-request needs explicit opt-out.

## Supabase MCP — project & environment policy

Two Supabase MCP servers are available; they are **not interchangeable**:

- **`supabase`** (project-scoped, configured in `.mcp.json`) — pinned to the **fluent** project, ref `etweuchyetglyhlgikwj`. Use this server for ALL Supabase MCP work in this repo.
- **`claude.ai Supabase`** (account-scoped) — can list/create/pause any project in the account. Use it only for read-only account-level questions. Never use it to run SQL, migrations, or any mutation, and never target any project other than `fluent` with it.

**Development by default — production only on explicit instruction:**

- Every Supabase MCP call targets the **development** data of the `fluent` project. As of 2026-07 that is the project's primary database (ref `etweuchyetglyhlgikwj`): the app's dev `.env` points at it and no production environment exists yet.
- The moment a production environment exists (a production Supabase branch, a separate prod project, or whatever database the deployed app serves), it is **off-limits by default**: no `execute_sql`, DDL, `apply_migration`, `reset_branch`, `merge_branch`, `pause_project`/`restore_project`, or edge-function deploys against it unless my **current** message explicitly says to target production. Permission given for one task never carries over to the next.
- If Supabase branching gets enabled: do all work on a development branch; `main` is production. `merge_branch` (dev → prod) always requires my explicit go-ahead, even if the migration was already verified on dev.
- If you cannot tell whether a ref/branch/URL is dev or prod, stop and ask before any write — and prefer asking before reading production data too.
- ⚠️ **Shared database:** the fluent database also holds an unrelated app's tables (`irregular_verbs`, `user_progress`). Never reset/wipe the whole database and never touch those tables; scope all DDL and data changes to fluent's own tables.

## Supabase agent skills

This repo vendors two Supabase agent skills under `.agents/skills/` (tracked in `skills-lock.json`): `supabase` and `supabase-postgres-best-practices`. When doing any Supabase work — auth, RLS, migrations, schema, or query optimization — consult them. Key rules they enforce:
- Verify Supabase APIs against current docs/changelog rather than memory; signatures change between versions.
- Enable RLS on every table in exposed schemas; `TO authenticated` alone is not authorization — combine it with an ownership predicate. UPDATE policies need both `USING` and `WITH CHECK`.
- Never use `user_metadata` for authorization; never expose `service_role`/secret keys in `NEXT_PUBLIC_` vars.
- For schema changes, iterate with `execute_sql` (MCP) / `supabase db query`, not `apply_migration`; generate the migration only when ready.
