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

- 2026-07-10 — **CSV Import in a Side Panel (+ paste-to-upload, higher limits, summary UX, optional fields)** completed on branch `feature/csv-import-side-panel` (merged to `main` via `--no-ff`). Relocated CSV import from the dedicated `/vocabulary/decks/[deckId]/import` page into a shadcn `Sheet` (new `csv-import-sheet.tsx` + `import-csv-button.tsx`, mirroring `AddCardButton`→`CardFormSheet`); deleted the old route and the orphaned `csv-import-form.tsx`. Then extended the flow: **paste-to-upload** (window-level `paste` listener, accepts a `.csv` file or raw CSV text wrapped into a `pasted.csv` File; cross-OS via the native `paste` event); **higher limits** (5000 rows / 8 MB, kept in sync with `serverActions.bodySizeLimit: "8mb"` in `next.config.ts` — load-bearing); **summary UX** (copy-errors button on the Errors section, "Import another file" moved above the error list); and **optional import fields** aligned with the manual form (`REQUIRED_COLUMNS` → just `word`+`translation`; blank optionals stored as `null` to satisfy DB CHECK constraints; new example-pairing rule — a sentence without its translation errors). Tests 135→**137** (`npm test` 137/137; `npm run build` + `npm run lint` pass). ⚠️ **Browser end-to-end verification was NOT run** (cannot authenticate to the user's Supabase account) — live upload/paste, the 8 MB caps, the copy button, and the optional-field/pairing validation against the real DB are unconfirmed. Committed only this feature's files; the seven untracked auth/refactor specs were left untracked. No `origin` remote, so nothing was pushed. Full entry in `context/feature-history.md`. **Status: Completed.**
