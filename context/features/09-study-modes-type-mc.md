# Study Modes — Type & Multiple Choice

> **Study build — step 2 of 3.** Depends on
> `08-study-engine-sm2-flashcard.md` (the queue, SM-2 core, `study_session`
> table, and the session shell must exist).

## Goal

Add the two remaining learning modes from the overview on top of step 1's
engine: **Type** (show word → user types the translation → auto-checked) and
**Multiple choice** (show word → pick the correct translation from 4 options).
Both reuse the **same SM-2 queue, scheduling, and session logging** — only the
prompt/answer UI and how a rating is derived differ. A **mode picker** on the
deck detail page lets the user choose how to study.

## Decisions locked in this spec

- **The mode is chosen before the session starts.** Add a **mode selector** to
  the deck detail Study control (three buttons/menu: Flashcard · Type ·
  Multiple choice) → `/vocabulary/decks/[deckId]/study?mode=<mode>`. The study
  page reads `?mode` (default `flashcard`), validates it, and renders the
  matching UI. `startStudySession` already records `mode`.
- **Answer → rating mapping** (auto-graded modes have no self-rating):
  - **Correct → `good`** (`q = 4`). **Incorrect → `again`** (`q = 1`).
  - An optional "I knew it instantly" fast-path is **out of scope**; keep the
    binary mapping simple and consistent between Type and MC.
- **Type-mode answer matching** (locks overview open-question #2), all in a pure
  helper `lib/study/answer-match.ts`:
  - **Trim** surrounding whitespace, **case-insensitive**,
    **accent/diacritic-insensitive** (NFD normalize + strip combining marks),
    collapse internal whitespace.
  - **Accept the translation OR either synonym** as correct (synonyms are
    target-language, but matching against all three answers is forgiving and
    matches the overview's "accept either synonym/translation" hint).
  - No fuzzy/edit-distance matching in this step (documented future refinement).
- **Multiple-choice distractors** (locks overview open-question #3), pure helper
  `lib/study/choices.ts`:
  - 1 correct + **3 distractors** drawn from **other cards' translations in the
    same deck** (distinct, case-insensitive, excluding the answer & synonyms),
    then shuffled.
  - **Small-deck fallback:** if the deck has **fewer than 4 cards total**, MC is
    **unavailable** — the deck detail MC option is disabled with a hint
    ("Add at least 4 cards to use multiple choice"), and the study page guards
    the same (redirect to flashcard with a toast if forced via URL). If there
    are ≥ 4 cards but a given card can't find 3 unique distractors, fill from
    the whole deck's translation pool; never render fewer than 4 options.
  - **Determinism for tests:** the pure helpers take an injected shuffle/RNG
    (e.g. a seeded permutation) so `lib/study/*.test.ts` is deterministic —
    `Math.random()` is not called inside the pure module.

## Requirements

### Pure logic (`lib/study/`, unit-tested, no I/O)

- `answer-match.ts`: `normalizeAnswer(s)` (trim/lowercase/deburr/collapse) and
  `isCorrect(input, { translation, synonym1, synonym2 })`. Tests: exact,
  case/accent/whitespace variants, each synonym accepted, clear wrong answers,
  empty input.
- `choices.ts`: `buildChoices(card, deckTranslations, shuffle) → string[4]` and a
  `canUseMultipleChoice(deckCardCount)` guard. Tests: 3 unique distractors +
  correct; dedupe against synonyms/answer; small-deck → guard false; padding
  when distinct distractors are scarce; always length 4 when allowed.

### Study session UI (extends step 1's shell)

- Refactor `study-session.tsx` to switch on `mode` (or split into
  `flashcard-view` / `type-view` / `multiple-choice-view` sharing the
  session progress/exit/summary chrome — prefer small focused components).
- **Type view:** show `word`; an `Input` + submit (Enter); on submit show
  **correct/incorrect** feedback (reveal the accepted answer + synonyms +
  examples like the flashcard back) and a **Continue** button that advances.
  The rating is derived (correct → good, incorrect → again) and sent via the
  **existing `reviewCard` action** — no new scheduling code.
- **Multiple-choice view:** show `word` and **4 option buttons**; on pick,
  highlight correct/incorrect (disable further picks), reveal, **Continue**.
  Same derived-rating → `reviewCard` path.
- Both modes: same **progress indicator**, **Exit**, and end-of-queue
  **summary** (now meaningfully showing accuracy since these modes auto-grade).
- Large tap targets / single-column / touch-friendly per overview (MC options
  and the type input must be comfortable on phone).

### Deck detail page

- Replace the single Study button with a **mode picker** (Flashcard / Type /
  Multiple choice). Disable **Type & MC** appropriately: MC disabled when
  `< 4` cards; all modes disabled when the deck has **0 cards**. Each enabled
  option links to the study route with `?mode=`.

### Server / actions

- **No new server action** — `reviewCard`, `startStudySession`,
  `endStudySession` from step 1 are reused as-is. The only server-side change is
  the study **page** reading & validating `?mode` and fetching the deck's
  translation pool (for MC) alongside the queue.
- If MC is requested but the deck is too small, the page **redirects** to the
  flashcard mode (or back to the deck) rather than rendering a broken quiz.

### Conventions / acceptance

- Server components by default; `"use client"` only for the mode views; strict
  TS; shadcn via CLI; pure helpers hold all matching/distractor logic.
- **Unit tests:** `answer-match.test.ts` and `choices.test.ts` green; suite
  stays green overall. No component tests (out of scope per repo policy).
- `npm run build` passes; lint clean.
- Verified in the browser: type mode accepts case/accent/whitespace/synonym
  variants and rejects wrong answers, updating `due_date` accordingly; MC shows
  4 shuffled options with exactly one correct, grades correctly, and is disabled
  on a <4-card deck; both modes log to `study_session` with the right `mode` and
  accuracy.

## Out of scope

- **Real dashboard** — step 3 (`10-real-dashboard.md`).
- Fuzzy/edit-distance type matching, self-rating in auto-graded modes,
  configurable distractor difficulty, and cross-deck study — future refinements.
- Any change to the SM-2 algorithm or scheduling from step 1.
