# CSV Import

> **Vocabulary build — step 3 of 4.** Depends on `05-deck-detail-manual-cards.md`
> (`card` / `tag` / `card_tag` tables and the deck detail page must exist).

## Goal

Let users **bulk-import cards into a deck from a CSV file**, implementing the
overview's CSV Import Spec exactly: strict header validation, per-row
required-field errors with row numbers, duplicate skipping, an
**added / skipped / errors** summary, and a downloadable template. Lives at
`/vocabulary/decks/[deckId]/import`, reached from an **Import CSV** button on
the deck detail page.

## Decisions locked in this spec

- **Required columns stay strict** (overview open question #6): every column
  except `tags` is required on every row, exactly as specified. Loosening
  this is a deliberate future change, not an import-time convenience.
- **Partial success is allowed**: valid rows are inserted even when other
  rows error or are skipped — that is what the added/skipped/errors summary
  reports. No all-or-nothing transaction.
- **Duplicates are always skipped, never merged** — same rule as manual
  entry: case-insensitive, trimmed `word` match within the deck, checked
  against both existing cards **and earlier rows in the same file**.
- **Parsing uses `papaparse`** (+ `@types/papaparse`), server-side — example
  sentences will contain commas and quotes; no hand-rolled splitting.
- **Guardrails**: file ≤ 1 MB (the server-action body default) and ≤ 500
  data rows per import; both rejected with a friendly message.

## Requirements

### Template

- Static file in `public/` (e.g. `public/fluent-card-import-template.csv`):
  the exact header row plus **one sample data row**, UTF-8.
- Header (exact names, exact order — from the overview):

  ```csv
  word,translation,synonym_1,synonym_2,example_1,example_1_translation,example_2,example_2_translation,example_3,example_3_translation,tags
  ```

### Import page (`/vocabulary/decks/[deckId]/import`)

- Server page (deck fetched via server client, `notFound()` when RLS yields
  nothing) with a client upload form: file input (`accept=".csv"`),
  **Download template** link, a short rules summary (required columns,
  duplicates skipped, UTF-8), and an Import button with pending state.
- Deck detail page gets the **Import CSV** button (placement per overview
  layout), and the step-2 empty state's CSV mention becomes a real link.
- Breadcrumb continues to show the deck name (mechanism from step 2).

### Import server action (`actions/import.ts`)

- Receives the file via FormData; validates ownership through the deck query
  (RLS-backed), size and row caps, and strips a UTF-8 BOM if present.
- **Header validation**: must match the template's names and order exactly →
  otherwise the whole file is rejected with a clear message.
- **Per-row processing** (row numbers are 1-based counting the header, so
  the first data row is row 2 — state the convention in the UI):
  - Missing/empty required field (all except `tags`) → **error** with row
    number and the offending column.
  - Duplicate `word` (vs. deck or earlier valid row) → **skipped** with row
    number and word.
  - Valid → collected for insert; `tags` split on commas, trimmed, deduped,
    then tag upsert + `card_tag` links per the step-2 rules (snake_case CSV →
    snake_case columns map 1:1).
- Valid rows **batch-inserted** (chunked if needed), not row-by-row.
- Returns `{ success, data, error }` where `data` is the summary:
  `added`, `skipped: [{ row, word }]`, `errors: [{ row, message }]`.
  `revalidatePath` for the deck detail and vocabulary grid.

### Result summary UI

- After import, the page shows the **added / skipped / errors** counts
  (e.g. three stat blocks) plus expandable per-row detail lists for skips and
  errors, a toast on completion, and clear next actions: **Back to deck** /
  **Import another file**.
- A rejected file (bad header, too big, not CSV, zero data rows) shows a
  single clear error, not a summary.

### Conventions / acceptance

- Server Action + Zod for scalar inputs, `{ success, data, error }`, sonner
  toasts, strict TS, shadcn primitives via CLI only; `npm run build` passes;
  lint clean.
- Verified in the browser with real files: the template imports cleanly; a
  file with a bad header is rejected; a mixed file yields correct
  added/skipped/errors with accurate row numbers; re-importing the same file
  skips everything; counts on `/vocabulary` and the deck detail update.

## Out of scope

- Column-mapping UI, other delimiters/encodings, or Excel formats — the
  strict template is the only contract.
- Updating existing cards from CSV (merge/overwrite) and CSV **export**.
- Async/queued imports with progress — the 500-row cap keeps one server
  action sufficient.
- Tag filter UI — step 4.
