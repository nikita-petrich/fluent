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
