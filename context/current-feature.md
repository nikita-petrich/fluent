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

- 2026-07-09 — **CSV Import** completed on branch `feature/csv-import` (merged to `main` via `--no-ff`). Spec: `context/features/06-csv-import.md` (vocabulary build, step 3 of 4). Bulk-import cards into a deck from a strict-format CSV at `/vocabulary/decks/[deckId]/import`, reached from an **Import CSV** button on the deck detail page. **No schema change** — reuses step-2's `card`/`tag`/`card_tag` tables and the `card_deck_id_word_key` unique index. **Server action** (`actions/import.ts`): validates `deckId` (Zod) + deck ownership (RLS), size ≤ 1 MB, `.csv`, ≤ 500 rows; strips BOM; parses with **`papaparse`** (header off → exact names+order validated, else file rejected). Per-row (1-based, header = row 1): first missing required column (all except `tags`) → error; duplicate `word` (case-insensitive, vs deck **and** earlier valid rows) → skipped; valid rows **batch-inserted** (chunks of 200) then tags upserted once + `card_tag` links inserted. Partial success; returns `{ success, data: { added, skipped, errors }, error }` + `revalidatePath`. Rejected files (too big / not CSV / no rows / bad header) → single clear error, not a summary. **UI:** full-width server page (deck-name breadcrumb, `notFound()` on RLS miss) + client form with a **drag-and-drop dropzone** (composed from primitives, `CloudUpload`/`FileText` icons, `.csv` guard, selected-file card with name/size/remove), Download-template button, rules summary, and a result view (added/skipped/errors stat blocks + expandable `<details>` per-row lists, toast, Back-to-deck / Import-another). Static template in `public/`; hand-written `types/import.ts`; new deps `papaparse` + `@types/papaparse`. `npm run build` passes; changed files lint clean. Verified the parse/classification logic with a Node harness over the real `papaparse` + real fixtures (17/17: template 1 row, clean file adds 3, bad header rejected, mixed file `added=2/skipped=[4,6]/errors=[3,7]`, re-import skips all, quoted commas OK); DB-write path reuses the proven step-2 pattern. Throwaway SQL-seeded test user + deck fully cleaned up; real account untouched. Committed only this feature's scope (specs `07`–`13` and a concurrent `coding-standards.md` edit left alone). No `origin` remote, so nothing pushed. Full entry in `context/feature-history.md`. **Status: Completed.**
