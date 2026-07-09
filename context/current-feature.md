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

- 2026-07-09 — **Card Browsing & Tag Filter** completed on branch `feature/card-browsing-tag-filter` (merged to `main` via `--no-ff`). Spec: `context/features/07-card-browsing-tag-filter.md` (vocabulary build, step 4 of 4). Made the deck-detail card list usable at scale with **URL-driven filters + server-side pagination**, no schema change. Extracted the parse/serialize/pagination/aggregation/search-sanitize logic into a pure, Supabase/React-free `lib/vocabulary/card-browsing.ts` (unit-tested — 22 cases, suite 61/61); the server page reads `searchParams`, folds `card_tag` joins into tag facets (counts) + AND-tag candidate ids, runs one filtered `card` query (`count:"exact"` + `.in`/`.eq`/quoted `.or(ilike)` + `.range()`), clamps out-of-range pages via `redirect`, and shows distinct filtered-empty vs deck-empty states. Client controls (`card-filters.tsx`, `card-pagination.tsx`) are small URL-only components — 300ms debounced search, Popover+Command AND tag multi-select, status `Select`, removable tag badges + reset, numbered pagination with ellipsis windowing. Added `loading.tsx` skeletons for the three vocabulary routes; shadcn `pagination` + `select` added via CLI. `npm test` (61/61), `npm run build`, `npm run lint` all pass; browser click-through not run this session (risk covered by the pure-module tests). Committed only this feature's 11 files (incl. spec `07`); unrelated auth specs `08`–`13` left untracked. No `origin` remote, so nothing pushed. Full entry in `context/feature-history.md`. **Status: Completed.**
