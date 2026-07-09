// Study types. Hand-written (no Supabase CLI `gen types` in this environment).
// `StudySession` mirrors a `public.study_session` row (snake_case). The study
// engine (step 4) writes these rows and starts writing the card table's
// previously inert SM-2 columns.

// The three learning modes. Only `flashcard` is implemented in step 1; `type`
// and `multiple_choice` arrive in step 2, but sessions are mode-tagged now so
// the column never needs backfilling.
export type StudyMode = "flashcard" | "type" | "multiple_choice";

// Self-rating on a flashcard. Maps to an SM-2 quality `q` in lib/study/sm2.ts:
// again→1, hard→3, good→4, easy→5. `q < 3` is a lapse; `q >= 3` is a pass.
export type Rating = "again" | "hard" | "good" | "easy";

export interface StudySession {
  id: string;
  user_id: string;
  deck_id: string;
  mode: StudyMode;
  started_at: string;
  ended_at: string | null;
  cards_reviewed: number;
  correct_count: number;
  created_at: string;
}

// The subset of a card the study session needs client-side: its content (shown
// on the flashcard) plus the SR fields the scheduler reads. Trimmed from the
// full `Card` row so the queue payload stays lean.
export interface QueueCard {
  id: string;
  word: string;
  translation: string;
  synonym_1: string | null;
  synonym_2: string | null;
  example_1: string | null;
  example_1_translation: string | null;
  example_2: string | null;
  example_2_translation: string | null;
  example_3: string | null;
  example_3_translation: string | null;
  ease_factor: number;
  interval_days: number;
  repetitions: number;
  due_date: string;
  last_reviewed_at: string | null;
}
