// Pure card validation schemas and mapping helpers, extracted from
// `actions/card.ts` so they can be unit-tested directly. A `"use server"` file
// may only export async functions, so this logic lives here (no directive) and
// the action imports it.

import { z } from "zod";

// Postgres unique-violation code, raised by the `card_deck_id_word_key` index
// when a deck already holds the same word (case-insensitive, trimmed).
export const UNIQUE_VIOLATION = "23505";

export const TEXT_MAX = 200;
export const SENTENCE_MAX = 500;
// Matches the DB `tag.name` length check.
export const TAG_NAME_MAX = 50;

// A required, trimmed, non-empty text field with a length cap. Mirrors the DB
// non-empty CHECK constraints so client and server reject the same input.
export const requiredText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `${label} must be ${max} characters or fewer.`);

// An optional trimmed text field: blank collapses to null so the column stays
// clean (and satisfies the non-empty CHECK, which passes on NULL).
export const optionalText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be ${max} characters or fewer.`)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null));

// Shared content fields for create + edit. The form sends camelCase; DB columns
// are snake_case, mapped on write. Only `word` and `translation` are required;
// synonyms, examples, and tags are optional.
export const cardContentShape = {
  word: requiredText("Word", TEXT_MAX),
  translation: requiredText("Translation", TEXT_MAX),
  synonym1: optionalText("Synonym 1", TEXT_MAX),
  synonym2: optionalText("Synonym 2", TEXT_MAX),
  example1: optionalText("Example 1", SENTENCE_MAX),
  example1Translation: optionalText("Example 1 translation", SENTENCE_MAX),
  example2: optionalText("Example 2", SENTENCE_MAX),
  example2Translation: optionalText("Example 2 translation", SENTENCE_MAX),
  example3: optionalText("Example 3", SENTENCE_MAX),
  example3Translation: optionalText("Example 3 translation", SENTENCE_MAX),
  // Chip input sends an array of tag names; normalized into distinct, lowercased
  // names below.
  tags: z.array(z.string()).optional().default([]),
};

export const createCardSchema = z.object({
  deckId: z.string().uuid(),
  ...cardContentShape,
});

export const updateCardSchema = z.object({
  id: z.string().uuid(),
  deckId: z.string().uuid(),
  ...cardContentShape,
});

export const deleteCardSchema = z.object({
  id: z.string().uuid(),
  deckId: z.string().uuid(),
});

export type CreateCardInput = z.input<typeof createCardSchema>;
export type UpdateCardInput = z.input<typeof updateCardSchema>;

// Normalize the tag names into distinct, lowercased, non-empty values. Lower-
// casing is what makes the per-user `(user_id, name)` uniqueness effectively
// case-insensitive, so "Travel" and "travel" collapse to one tag. Over-long
// names (beyond the DB check) are dropped defensively.
export function normalizeTags(names: string[]): string[] {
  const seen = new Set<string>();
  for (const raw of names) {
    const name = raw.trim().toLowerCase();
    if (name && name.length <= TAG_NAME_MAX) {
      seen.add(name);
    }
  }
  return [...seen];
}

// Map validated camelCase content fields to the snake_case DB columns. Values
// are already trimmed by Zod.
export function toCardColumns(data: z.infer<typeof createCardSchema>) {
  return {
    word: data.word,
    translation: data.translation,
    synonym_1: data.synonym1,
    synonym_2: data.synonym2,
    example_1: data.example1,
    example_1_translation: data.example1Translation,
    example_2: data.example2,
    example_2_translation: data.example2Translation,
    example_3: data.example3,
    example_3_translation: data.example3Translation,
  };
}
