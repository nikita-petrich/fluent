# Current Feature

<!--- Feature name and short description --->

## Status

<!--- Not started | In Progress | Completed --->

## Goal

<!--- Goals and requirements--->

## Notes

<!--- Any extra notes --->

## History

<!--- Keep this updated. Earliest to latest --->

- 2026-06-27 — **Landing Page** documented in `current-feature.md`; status set to In Progress. Spec: `context/features/01-landing-page.md`. Branch: `feature/landing-page`.
- 2026-06-28 — **Landing Page** completed. Replaced the Next.js + Supabase starter at `/` with Fluent's public landing page (hero, 4-card features, 3-step how-it-works, modules grid, final CTA, footer). Added a sticky public `LandingHeader` with auth-aware actions (`LandingAuthButton`) and the theme toggle, shown on the landing page and all `/auth/*` pages via a new `app/auth/layout.tsx`; the six auth pages were simplified to drop their duplicated full-screen wrapper. The header hides the redundant auth action on its own page (no "Sign in" on `/auth/login`, no "Get started" on `/auth/sign-up`). `npm run build` passes. **Status: Completed.**
- 2026-06-28 — **Basic Dashboard Page** documented in `current-feature.md`; status set to In Progress. Spec: `context/features/02-basic-dashboard-page.md`. Branch `feature/basic-dashboard-page` to be created next. Flagged a spec/repo conflict: spec says Tailwind v3, repo is on Tailwind v4 — building against v4.
- 2026-06-29 — **Basic Dashboard Page** completed on branch `feature/basic-dashboard-page`. Added a shared, auth-gated `(app)` route group (`app/(app)/layout.tsx`) with a collapsible icon sidebar (`components/app/app-sidebar.tsx` — Dashboard/Vocabulary nav + footer `NavUser` profile dropdown with Profile / Log out) and a shared header (`components/app/app-header.tsx` — sidebar trigger, route-derived breadcrumbs, `ThemeSwitcher`). Built `/dashboard` (4 stat cards, 14-day reviews area chart in `components/app/activity-chart.tsx`, recent-activity table), plus `/vocabulary` (deck grid) and `/profile` (mock-user view) placeholders. Generated shadcn primitives via CLI (sidebar, breadcrumb, chart, table, avatar, separator, sheet, tooltip, skeleton + `use-mobile` hook); extended `lib/mock-data.ts` with `mockDailyReviews` and `mockStudySessions`. Added `--sidebar-*` tokens to `app/globals.css` in the project's neutral HSL-triplet v4 convention (reverted the CLI's blue-tinted `@theme inline` block). Removed the starter `app/protected/` and re-pointed all four `/protected` references to `/dashboard`. `npm run build` passes (all three pages prerender static); new source lints clean (pre-existing `eslint .`-over-`.next/` noise is unrelated). **Status: Completed.**
