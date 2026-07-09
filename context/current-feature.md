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

- 2026-07-09 — **Study Engine — SM-2, Queue & Flashcard Mode** completed on branch `feature/study-engine-sm2-flashcard` (merged to `main` via `--no-ff`, `b08e834`). Spec: `context/features/08-study-engine-sm2-flashcard.md` (Phase 4, step 1 of 3). Built the spaced-repetition core: `study_session` table (migration + owner-scoped RLS, indexed; `get_advisors` clean), a pure SM-2 scheduler + due-queue ordering + app-tz day-boundary helper in `lib/study/` (all unit-tested, no mocking), server actions (`start`/`review`/`end` in `actions/study.ts`, Zod-validated, `{success,data,error}`) that write the card's previously inert SR columns, a study page at `/vocabulary/decks/[deckId]/study` (with an "All caught up 🎉" empty state) plus a client flashcard session (3D flip, `n/total` progress, again/hard/good/easy ratings, summary), and a primary **Study** button on the deck-detail header (due-count badge, disabled when the deck has no cards). Flashcard mode only; type & MC are step 2. **Tests:** suite 61→**92** (+31: sm2, queue, action flows). `npm test` 92/92, `npm run build`, and `npm run lint` all pass. ⚠️ **Browser end-to-end verification was skipped at the user's request** — the spec's manual acceptance checks (live study flow, due-date/status changes, badge refresh) are covered by unit tests but not confirmed in the running app. Temp SQL test cards were cleaned up. No `origin` remote, so nothing was pushed. Full entry in `context/feature-history.md`. **Status: Completed.**
