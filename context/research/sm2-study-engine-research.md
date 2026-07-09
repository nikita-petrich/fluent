# SM-2 Study Engine Research

## Output

`docs/sm2-study-engine.md`

## Research

How to implement the SM-2 spaced-repetition study engine for Fluent's Vocabulary
module (build phase 4): the per-review update algorithm, the "due today" queue, the
three study modes (flashcard / type / multiple choice), and how `study_session`
logging feeds the dashboard streak.

## Include

- SM-2 update rules mapped onto the `card` SR columns (`ease_factor`, `interval`,
  `repetitions`, `due_date`, `last_reviewed_at`, `status`) — the lapse path (`q < 3`),
  the advance path (`q >= 3`), and the `learning → mastered` threshold.
- The "cards due today" query, scoped per user/deck via RLS.
- Type-mode answer matching (trim, case/accent-insensitivity, accepting synonyms) and
  multiple-choice distractor selection (needs >= 4 cards; small-deck fallback) — the
  open questions from project-overview.md (#2–#5).
- What `study_session` rows to write per session and how streak is computed (timezone).
- Which `card` columns/defaults already exist vs. what a new migration must add.

## Sources

- `@context/project-overview.md` (SM-2 section, data model, open questions 2–5)
- `@context/coding-standards.md` (Zod validation, `{ success, data, error }` actions, RLS)
- `supabase/migrations/` — the existing `card` schema (SR columns + status)
- `@types/card.ts`, `@actions/card.ts` for the current card shape and action patterns
- Supabase MCP (`list_tables`, inspect the `card` table) — dev data only, read-only
- Context7 MCP for Supabase/Next.js query-API details
