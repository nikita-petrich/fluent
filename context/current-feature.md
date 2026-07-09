# Current Feature

<!--- Feature name and short description --->

## Status

<!--- Not started | In Progress | Completed --->

## Goals

<!--- Goals and requirements--->

## Notes

<!--- Any extra notes --->

## History

<!--- Latest entry only. Full archive lives in context/feature-history.md
(not auto-loaded). On completion: append the full entry there, keep only the
newest one here. --->

- 2026-07-09 — **Deck Creation** completed on branch `feature/deck-creation` (merged to `main` via `--no-ff`). Spec: `context/features/04-deck-creation.md` (vocabulary build, step 1 of 4). Turned `/vocabulary` into the real deck hub: `deck` table (owner-only RLS) with create/edit/delete via a shared dialog, kebab menu, and AlertDialog-confirmed delete. Languages became a DB entity (superseding the spec's free-text decision, at the user's request): a `language` reference table (full ISO 639-1, `code` PK + `name`, read-only RLS) that `deck.source_language`/`target_language` FK into, chosen through searchable shadcn comboboxes (Popover + Command) and resolved code→name for display. Language data lives in `supabase/seed.sql` (idempotent), applied by a new `npm run db:seed` (`scripts/db-seed.sh`, psql-based, non-destructive) — kept out of the migration; fresh-DB order is `db:migrate` then `db:seed`. Server actions (`actions/deck.ts`) with Zod + `{success,data,error}` + sonner toasts; hand-written `types/deck.ts`/`types/language.ts`; shadcn `dialog`/`alert-dialog`/`textarea`/`command`/`popover` via CLI (only new dep `cmdk`). `npm run build` passes, new source lints clean, verified end-to-end in a headless browser (create/search/edit/delete, zero console errors), test user cleaned up. `mockDecks` retained for the dashboard. No `origin` remote, so nothing pushed. Full entry in `context/feature-history.md`. **Status: Completed.**
