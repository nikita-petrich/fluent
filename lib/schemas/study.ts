// Pure study-action input schemas, extracted from `actions/study.ts` so they can
// be unit-tested directly. A `"use server"` file may only export async
// functions, so this logic lives here (no directive) and the action imports it.

import { z } from "zod";

import type { Rating, StudyMode } from "@/types/study";

// Kept in sync with the DB CHECK on study_session.mode and the Rating/StudyMode
// unions in types/study.ts.
export const STUDY_MODES = ["flashcard", "type", "multiple_choice"] as const;
export const STUDY_RATINGS = ["again", "hard", "good", "easy"] as const;

// Compile-time guards that the const tuples stay aligned with the type unions.
const _modes: readonly StudyMode[] = STUDY_MODES;
const _ratings: readonly Rating[] = STUDY_RATINGS;
void _modes;
void _ratings;

export const startStudySessionSchema = z.object({
  deckId: z.string().uuid(),
  mode: z.enum(STUDY_MODES),
});

export const reviewCardSchema = z.object({
  cardId: z.string().uuid(),
  rating: z.enum(STUDY_RATINGS),
  sessionId: z.string().uuid(),
});

export const endStudySessionSchema = z.object({
  sessionId: z.string().uuid(),
});

export type StartStudySessionInput = z.input<typeof startStudySessionSchema>;
export type ReviewCardInput = z.input<typeof reviewCardSchema>;
export type EndStudySessionInput = z.input<typeof endStudySessionSchema>;
