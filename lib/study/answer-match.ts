// Type-mode answer matching. Pure and I/O-free — the type-mode view calls
// `isCorrect` to decide correct/incorrect before deriving the SM-2 rating, so it
// unit-tests directly with no mocking.
//
// Matching is intentionally forgiving (locks overview open-question #2): trim
// surrounding whitespace, case-insensitive, accent/diacritic-insensitive (NFD
// normalize + strip combining marks), and collapse internal whitespace. A typed
// answer counts as correct if it matches the translation OR either synonym. No
// fuzzy/edit-distance matching in this step (documented future refinement).

// The accepted answers for a card: its translation plus (optionally) two
// target-language synonyms. Matching against all three is forgiving and matches
// the overview's "accept either synonym/translation" hint.
export interface AnswerTargets {
  translation: string;
  synonym1: string | null;
  synonym2: string | null;
}

/**
 * Normalize a typed answer for comparison: trim, lowercase, strip diacritics
 * (NFD + remove combining marks), and collapse runs of internal whitespace to a
 * single space. Returns "" for empty/whitespace-only input.
 */
export function normalizeAnswer(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

/**
 * True when `input`, normalized, equals the normalized translation or either
 * normalized synonym. Empty input (or an empty/whitespace-only target) never
 * matches.
 */
export function isCorrect(input: string, targets: AnswerTargets): boolean {
  const normalized = normalizeAnswer(input);
  if (normalized === "") return false;

  return [targets.translation, targets.synonym1, targets.synonym2].some(
    (target) => {
      if (!target) return false;
      const normalizedTarget = normalizeAnswer(target);
      return normalizedTarget !== "" && normalizedTarget === normalized;
    },
  );
}
