# Flashcard Study Card Redesign

## Status

In Progress

## Goals

- Restyle the flashcard study card (front + back) to match the provided design mockup, with all text in **English**.
- Front: target-language label (e.g. "ENGLISH") above the word, the word, a "Tap to flip" affordance + flip icon.
- Back: source-language label (e.g. "GERMAN") above the translation, synonyms as **chips/badges**, and example sentence + translation pairs under an "Examples" label.
- Header: show the deck name + "Card N / M" progress and a "Space to flip" hint.
- Implement **Space-to-flip** (keyboard) in flashcard mode, matching the hint.
- Remove the inner scrollbar inside the flashcard back (`overflow-y-auto`).

## Notes

**Decisions (locked 2026-07-10):**

- **Language labels = English language names**, resolved from the `language` table (`code → name`, names are already English e.g. `de → German`). "Translate the German to English" is satisfied this way — the mockup's "DEUTSCH" was the *data* (source language name for an English→German deck), so it becomes "German". Front label = deck `target_language` name (the word's language); back label = `source_language` name (the translation's language).
- **Synonyms as chips** — shadcn `Badge` (secondary), like the mockup's "consider" / "regard" pills (currently plain comma-joined text in `card-back.tsx`).
- **Space-to-flip + hint** — add a Space keydown handler that flips, and show "Space to flip" in the header.

**Implementation:**

- Data: the study page (`app/(app)/vocabulary/decks/[deckId]/study/page.tsx`) currently fetches only `deck.name`. Add `source_language, target_language` to the deck select + a `language` table read (`code, name`), resolve both names, and pass `sourceLanguageName` / `targetLanguageName` down through `StudySession` → `FlashcardView` / `CardBack`. `QueueCard` has no language info, so this is deck-level, passed as props.
- Files: `components/app/study/flashcard-view.tsx` (front/back layout, language labels, Space handler, remove `overflow-y-auto`), `components/app/study/card-back.tsx` (synonym chips, optional language label), `components/app/study/study-session.tsx` (header hint + thread language props), the study page (data), and possibly `types/study.ts` if a shared prop type helps.
- Space-to-flip must not hijack when a rating button is focused / in the auto-graded modes — scope the handler to flashcard mode only, and guard against typing contexts.
- Keep scope to the **flashcard** view's visual redesign; type/MC reveal share `CardBack`, so the synonym-chip change also improves them (acceptable, consistent).

## History

<!--- Latest entry only. Full archive lives in context/feature-history.md
(not auto-loaded). On completion: append the full entry there, keep only the
newest one here. --->

- 2026-07-10 — **CSV Import in a Side Panel (+ paste-to-upload, higher limits, summary UX, optional fields)** completed on branch `feature/csv-import-side-panel` (merged to `main` via `--no-ff`). Relocated CSV import from the dedicated `/vocabulary/decks/[deckId]/import` page into a shadcn `Sheet` (new `csv-import-sheet.tsx` + `import-csv-button.tsx`, mirroring `AddCardButton`→`CardFormSheet`); deleted the old route and the orphaned `csv-import-form.tsx`. Then extended the flow: **paste-to-upload** (window-level `paste` listener, accepts a `.csv` file or raw CSV text wrapped into a `pasted.csv` File; cross-OS via the native `paste` event); **higher limits** (5000 rows / 8 MB, kept in sync with `serverActions.bodySizeLimit: "8mb"` in `next.config.ts` — load-bearing); **summary UX** (copy-errors button on the Errors section, "Import another file" moved above the error list); and **optional import fields** aligned with the manual form (`REQUIRED_COLUMNS` → just `word`+`translation`; blank optionals stored as `null` to satisfy DB CHECK constraints; new example-pairing rule — a sentence without its translation errors). Tests 135→**137** (`npm test` 137/137; `npm run build` + `npm run lint` pass). ⚠️ **Browser end-to-end verification was NOT run** (cannot authenticate to the user's Supabase account) — live upload/paste, the 8 MB caps, the copy button, and the optional-field/pairing validation against the real DB are unconfirmed. Committed only this feature's files; the seven untracked auth/refactor specs were left untracked. No `origin` remote, so nothing was pushed. Full entry in `context/feature-history.md`. **Status: Completed.**
