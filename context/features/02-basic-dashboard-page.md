# Basic Dashboard Page

## Goal

Build the gated app shell for the Vocabulary module: a **collapsible sidebar**
and a **shared header with breadcrumbs**, plus a **basic dashboard** page.
The shell is shared across the app's authenticated pages so future modules and
pages plug into the same layout. Visual reference: shadcn
[dashboard-01 block](https://ui.shadcn.com/blocks#dashboard-01). All data is
**mocked** for now (see `lib/mock-data.ts`) — no Supabase wiring yet.

## Requirements

### Shell (shared across pages)

- **Collapsible sidebar** built from the shadcn `sidebar` primitive
  (`collapsible="icon"`), with:
  - **Dashboard** menu item → `/dashboard`
  - **Vocabulary** menu item → `/vocabulary`
  - **Profile** item in the sidebar footer (user block with avatar + name,
    dropdown with Profile / Log out).
- **Shared header** with:
  - sidebar trigger (toggles the collapsible sidebar),
  - **breadcrumbs** derived from the current route,
  - theme toggle (reuse existing `ThemeSwitcher`).
- Sidebar + header live in a single shared layout so Dashboard, Vocabulary, and
  Profile all render inside the same shell.
- Auth gating is handled by the existing `proxy.ts` (these routes are not public,
  so unauthenticated users are redirected to `/auth/login`).

### Dashboard page (`/dashboard`)

Mirror the dashboard-01 structure, themed for Fluent vocabulary stats:

- **Stat cards row**: current streak, cards due today, cards mastered, active
  decks (from mock data).
- **Activity chart**: reviews over the last 14 days (shadcn `chart` / area chart).
- **Recent activity / per-deck progress**: a table or card list fed by mock data.

### Pages sharing the shell

- `/dashboard` — the dashboard described above.
- `/vocabulary` — placeholder listing decks from mock data (deck grid).
- `/profile` — placeholder profile view from mock user.

### Cleanup

- **Remove the starter `/protected` page** (`app/protected/`, including its
  `layout.tsx` and `page.tsx`). It is the leftover Next.js + Supabase starter
  area and is superseded by the new gated `(app)` shell. Re-point anything that
  links to `/protected` (e.g. post-login redirect) to `/dashboard`.

### Constraints

- Generate all shadcn primitives via the **shadcn CLI** (`npx shadcn@latest add`),
  not hand-written. Compose app-specific components (sidebar, header) from them.
- shadcn **new-york** style, neutral base, light default — no custom theme.
- Tailwind **v3** (`tailwind.config.ts` + HSL CSS vars in `globals.css`).
- TypeScript strict, no `any`. Functional components. Server components by
  default; `"use client"` only where interactivity/hooks are needed.
- Mock data only, typed in `lib/mock-data.ts`.

## Out of scope

- Supabase queries / real auth data on these pages.
- Full Vocabulary (decks/cards CRUD) and Profile editing — placeholders only.
- The actual study engine, CSV import, SM-2.
