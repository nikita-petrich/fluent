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

- 2026-07-09 — **Study Modes — Type & Multiple Choice** completed on branch `feature/study-modes-type-mc` (merged to `main` via `--no-ff`, `920d188`). Spec: `context/features/09-study-modes-type-mc.md` (Phase 4, step 2 of 3). Added the two auto-graded modes on top of step 1's engine, reusing `reviewCard`/`startStudySession`/`endStudySession` unchanged (correct→`good`, incorrect→`again`). New pure, unit-tested helpers in `lib/study/`: `answer-match.ts` (`normalizeAnswer` trim/lowercase/deburr/collapse + `isCorrect` accepting translation or either synonym), `choices.ts` (`buildChoices` with an **injected shuffle** — no `Math.random()` inside — always length 4, distractors distinct/case-insensitive excluding answer & synonyms + `canUseMultipleChoice`), and `mode.ts` (`parseStudyMode`/`STUDY_MODES`). Refactored the monolithic `study-session.tsx` into a shared shell (session lifecycle/progress/exit/summary, now with an **accuracy** stat) that switches on `mode` to render focused `flashcard-view`/`type-view`/`multiple-choice-view` sharing a `card-back` reveal. Deck-detail Study button became a **mode-picker dropdown** (`study-mode-picker.tsx`) — MC disabled with a hint under 4 cards, all disabled at 0. The study **page** now reads/validates `?mode`, fetches the deck translation pool only for MC, and **redirects to flashcard (with a toast)** if MC is forced on a `<4`-card deck. No new server action. **Tests:** suite 92→**117** (+25: answer-match 10, choices 11, mode 4). `npm test` 117/117, `npm run build`, and `npm run lint` all pass. ⚠️ **Browser end-to-end verification was skipped at the user's request** — the spec's manual acceptance checks (live type/MC grading, due-date changes, MC-disabled on a <4-card deck, session logging with the right mode/accuracy) are covered by unit tests but not confirmed in the running app. No `origin` remote, so nothing was pushed. Full entry in `context/feature-history.md`. **Status: Completed.**
