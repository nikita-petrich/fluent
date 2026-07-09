// The SM-2 spaced-repetition scheduler (SuperMemo family, the same lineage as
// Anki). Pure and I/O-free — it takes a card's current SR state plus a rating
// and returns the next SR state — so it unit-tests directly with no mocking,
// same pattern as lib/csv.ts / lib/schemas/*. The "use server" study action
// only orchestrates DB reads/writes around it.

import type { CardStatus } from "@/types/card";
import type { Rating } from "@/types/study";

import { addDays, startOfToday } from "./time";

// Rating → SM-2 quality `q`. `again` is a full lapse; `hard` still passes (the
// classic SM-2 threshold is q >= 3) but nudges ease down; `good`/`easy` pass and
// hold/raise ease.
export const RATINGS: Record<Rating, number> = {
  again: 1,
  hard: 3,
  good: 4,
  easy: 5,
};

// The lowest an ease factor may fall — the standard SM-2 floor. Below this,
// intervals collapse too fast and a card churns forever.
export const MIN_EASE_FACTOR = 1.3;

// "Mastered" thresholds (locks overview open-question #4). A card is mastered
// once it is spaced out at least this many days AND its ease is healthy.
export const MASTERED_INTERVAL_DAYS = 21;
export const MASTERED_MIN_EASE = 2.0;

// The SR fields the scheduler reads. A subset of a card row (the study action
// passes the real columns; tests pass literals).
export interface SrState {
  ease_factor: number;
  interval_days: number;
  repetitions: number;
}

// The new SR state the scheduler produces. Column-named (snake_case) so the
// action can spread it straight into a card update.
export interface ScheduledState {
  ease_factor: number;
  interval_days: number;
  repetitions: number;
  due_date: string;
  last_reviewed_at: string;
  status: CardStatus;
}

// Round half-up to a whole number of days. Intervals are stored as integers.
function roundDays(value: number): number {
  return Math.round(value);
}

/**
 * Derive a card's status from its post-review SR state. A card that has never
 * been reviewed is `new`; once reviewed it is `mastered` when it has grown to
 * the mastered interval with a healthy ease, otherwise `learning`. Recomputed
 * every review, so a lapse (which resets the interval) can drop a card from
 * mastered back to learning.
 */
export function deriveStatus(
  intervalDays: number,
  easeFactor: number,
  hasBeenReviewed: boolean,
): CardStatus {
  if (!hasBeenReviewed) return "new";
  if (intervalDays >= MASTERED_INTERVAL_DAYS && easeFactor >= MASTERED_MIN_EASE) {
    return "mastered";
  }
  return "learning";
}

/**
 * Apply one SM-2 review to a card's SR state and return the next state.
 *
 * - `q < 3` (a lapse, i.e. `again`): repetitions reset to 0, interval back to 1
 *   day, ease nudged down (floored at 1.3), status → learning.
 * - `q >= 3` (a pass): repetitions increment; the interval grows
 *   1 → 6 → round(interval × ease); ease is nudged by the standard SM-2 formula
 *   (floored at 1.3); status recomputed against the mastered thresholds.
 *
 * `due_date` is start-of-today (in the app timezone) plus the new interval, so
 * every review on a given day schedules against the same day boundary.
 * `last_reviewed_at` is `today` (the review instant passed in).
 */
export function schedule(
  card: SrState,
  rating: Rating,
  today: Date,
): ScheduledState {
  const q = RATINGS[rating];

  // Ease is nudged by the standard SM-2 formula on every review and floored.
  const nextEase = Math.max(
    MIN_EASE_FACTOR,
    card.ease_factor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)),
  );

  let repetitions: number;
  let intervalDays: number;

  if (q < 3) {
    // Lapse: the card returns tomorrow and starts its ladder over.
    repetitions = 0;
    intervalDays = 1;
  } else {
    repetitions = card.repetitions + 1;
    if (repetitions === 1) {
      intervalDays = 1;
    } else if (repetitions === 2) {
      intervalDays = 6;
    } else {
      intervalDays = roundDays(card.interval_days * nextEase);
    }
  }

  const dueDate = addDays(startOfToday(today), intervalDays);
  // Reviewed at least once now, so the card is never `new` after this point.
  const status = deriveStatus(intervalDays, nextEase, true);

  return {
    ease_factor: nextEase,
    interval_days: intervalDays,
    repetitions,
    due_date: dueDate.toISOString(),
    last_reviewed_at: today.toISOString(),
    status,
  };
}
