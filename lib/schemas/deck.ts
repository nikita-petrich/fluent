// Pure deck validation schemas, extracted from `actions/deck.ts` so they can be
// unit-tested directly. A `"use server"` file may only export async functions,
// so this logic lives here (no directive) and the action imports it.

import { z } from "zod";

// Shared field validation for create + edit. The form sends camelCase; DB
// columns are snake_case, mapped on write. `description` collapses blank input
// to null so the column stays clean.
export const deckFieldsShape = {
  name: z
    .string()
    .trim()
    .min(1, "Deck name is required.")
    .max(100, "Deck name must be 100 characters or fewer."),
  // Language values are ISO codes chosen from the `language` table; the deck FK
  // enforces they exist, so we just check presence and a sane code length.
  sourceLanguage: z
    .string()
    .trim()
    .min(1, "Please select a source language.")
    .max(8, "Invalid source language."),
  targetLanguage: z
    .string()
    .trim()
    .min(1, "Please select a target language.")
    .max(8, "Invalid target language."),
  description: z
    .string()
    .trim()
    .max(500, "Description must be 500 characters or fewer.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
};

// Source and target must name different languages (case-insensitive).
export const languagesDiffer = (data: {
  sourceLanguage: string;
  targetLanguage: string;
}) => data.sourceLanguage.toLowerCase() !== data.targetLanguage.toLowerCase();

export const languagesDifferError = {
  message: "Source and target languages must be different.",
  path: ["targetLanguage"],
};

export const createDeckSchema = z
  .object(deckFieldsShape)
  .refine(languagesDiffer, languagesDifferError);

export const updateDeckSchema = z
  .object({ id: z.string().uuid(), ...deckFieldsShape })
  .refine(languagesDiffer, languagesDifferError);

export const deleteDeckSchema = z.object({ id: z.string().uuid() });

export type CreateDeckInput = z.input<typeof createDeckSchema>;
export type UpdateDeckInput = z.input<typeof updateDeckSchema>;
