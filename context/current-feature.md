# Current Feature

<!--- Feature name goes in the H1 above when active. --->

## Status

Not Started

## Goals

<!--- Bullet points of what success looks like. --->

## Notes

<!--- Additional context, constraints, or details from the spec. --->

## History

<!--- Latest entry only. Full archive lives in context/feature-history.md
(not auto-loaded). On completion: append the full entry there, keep only the
newest one here. --->

- 2026-07-10 — **Character Limits on All Inputs & Import Columns** completed on branch `feature/input-character-limits` (branched off the flashcard redesign; merged to `main` via `--no-ff`, bringing the redesign commit `d8fbedd` with it). Closed two gaps: **(1)** CSV import enforced no per-column length limits — added `COLUMN_MAX_LENGTH` in `lib/csv.ts` (word/translation/synonyms 200, examples 500, sourced from `lib/schemas/card.ts`) and a per-cell length check in `actions/import.ts` that rejects an over-long cell as a row error (`Column "word" exceeds 200 characters.`), matching the manual form. **(2)** Inputs lacking `maxLength` got caps: auth email 254 / password 72 (new `lib/schemas/auth.ts`) across the four auth forms, search 100 (`card-filters.tsx`), study answer `TEXT_MAX` 200 (`type-view.tsx`). Client `maxLength` is belt-and-suspenders; server/import are the authority. Tests 137→**139** (`npm test` 139/139; `npm run build` + `npm run lint` pass). The flashcard redesign (`d8fbedd`) rode in on the same merge. ⚠️ Import over-long-cell behavior not confirmed live (no auth to the user's Supabase). No `origin` remote, so nothing was pushed. Full entries in `context/feature-history.md`. **Status: Completed.**
