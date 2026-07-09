// Study-mode parsing. Pure — the study page validates `?mode` through
// `parseStudyMode`, and the deck-detail mode picker reads `STUDY_MODES` for its
// options, so the canonical mode list lives in one place.

import type { StudyMode } from "@/types/study";

// The three learning modes, in display order.
export const STUDY_MODES: readonly StudyMode[] = [
  "flashcard",
  "type",
  "multiple_choice",
] as const;

// The default when `?mode` is missing or unrecognized.
export const DEFAULT_STUDY_MODE: StudyMode = "flashcard";

/**
 * Parse a raw `?mode` value into a `StudyMode`, falling back to the default for
 * anything missing or unrecognized (arrays included, since a repeated query key
 * arrives as `string[]`).
 */
export function parseStudyMode(
  raw: string | string[] | undefined,
): StudyMode {
  if (typeof raw !== "string") return DEFAULT_STUDY_MODE;
  return (STUDY_MODES as readonly string[]).includes(raw)
    ? (raw as StudyMode)
    : DEFAULT_STUDY_MODE;
}
