// Multiple-choice option building. Pure and I/O-free — the study page fetches
// the deck's translation pool (RLS-scoped) and the MC view calls `buildChoices`
// with an injected shuffle, so this unit-tests deterministically with no
// `Math.random()` inside the module (locks overview open-question #3).

import { normalizeAnswer } from "@/lib/study/answer-match";

// The minimum deck size for multiple choice: 1 correct answer + 3 distractors.
export const MIN_MC_OPTIONS = 4;

// The bits of a card MC needs: the correct answer (its translation) and the
// synonyms to exclude from distractors (a synonym could otherwise appear as a
// "wrong" option that's actually acceptable).
export interface ChoiceCard {
  translation: string;
  synonym1: string | null;
  synonym2: string | null;
}

// A shuffle strategy, injected for determinism. Must return a new array (a
// permutation of its input) and not mutate the argument.
export type Shuffle = <T>(items: T[]) => T[];

/**
 * True when the deck is large enough for multiple choice (needs the correct
 * card plus 3 others → at least `MIN_MC_OPTIONS` cards total).
 */
export function canUseMultipleChoice(deckCardCount: number): boolean {
  return deckCardCount >= MIN_MC_OPTIONS;
}

/**
 * Build exactly 4 shuffled options for a card: the correct translation plus 3
 * distractors drawn from `deckTranslations` (the translations of the deck's
 * other cards).
 *
 * Distractors are distinct (case/accent-insensitive), exclude the correct
 * answer and the card's synonyms, and are picked in the order `shuffle` yields.
 * If fewer than 3 unique distractors survive that filter, the pool is padded
 * from the full `deckTranslations` (still excluding the answer & duplicates) so
 * the result is **always length 4** when the deck qualifies. The final options
 * are shuffled so the correct answer isn't always first.
 *
 * Precondition: the deck passes `canUseMultipleChoice`. With a compliant
 * `deckTranslations` (the deck's translations, ≥ 4 cards) at least 3 distinct
 * distractors exist, so the output length is 4.
 */
export function buildChoices(
  card: ChoiceCard,
  deckTranslations: string[],
  shuffle: Shuffle,
): string[] {
  const answer = card.translation;
  const answerKey = normalizeAnswer(answer);

  // Values that may not appear as a distractor: the answer and both synonyms.
  const excluded = new Set(
    [answer, card.synonym1, card.synonym2]
      .filter((v): v is string => Boolean(v))
      .map(normalizeAnswer),
  );

  // Collect distinct distractor candidates (by normalized key), preserving the
  // first surface form seen for each. Shuffle the source first so which surface
  // form / which of several equal candidates wins is random, not input-order.
  const seen = new Set<string>();
  const candidates: string[] = [];
  for (const translation of shuffle(deckTranslations)) {
    const key = normalizeAnswer(translation);
    if (key === "" || key === answerKey || excluded.has(key) || seen.has(key)) {
      continue;
    }
    seen.add(key);
    candidates.push(translation);
  }

  const distractors = candidates.slice(0, MIN_MC_OPTIONS - 1);
  const options = shuffle([answer, ...distractors]);
  return options;
}
