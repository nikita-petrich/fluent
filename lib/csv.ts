// Pure CSV-import helpers and constants, extracted from `actions/import.ts` so
// they can be unit-tested directly. A `"use server"` file may only export async
// functions, so this logic lives here (no directive) and the action imports it.

import { SENTENCE_MAX, TEXT_MAX } from "@/lib/schemas/card";

// Guardrails. The 8 MB cap must stay in sync with `serverActions.bodySizeLimit`
// in next.config.ts (the framework rejects a larger body before this action
// runs); the 5,000-row cap keeps a single synchronous action sufficient — rows
// are inserted in INSERT_CHUNK batches, so no queue is needed.
export const MAX_FILE_BYTES = 8 * 1024 * 1024;
export const MAX_DATA_ROWS = 5000;
// Insert cards in chunks so one oversized statement never trips a limit.
export const INSERT_CHUNK = 200;
// Matches the DB `tag.name` length check; over-long tags are dropped defensively.
export const TAG_NAME_MAX = 50;

// The exact header contract (names AND order), snake_case — identical to the DB
// column names, so the CSV maps 1:1. The header must always carry all columns;
// which VALUES are required per row is a separate contract (below).
export const CSV_COLUMNS = [
  "word",
  "translation",
  "synonym_1",
  "synonym_2",
  "example_1",
  "example_1_translation",
  "example_2",
  "example_2_translation",
  "example_3",
  "example_3_translation",
  "tags",
] as const;

// Required per row — mirrors the manual card form / `createCardSchema`: only
// `word` and `translation`. Synonyms, examples, and tags are optional and, when
// blank, stored as NULL (see the import action) so they satisfy the DB
// non-empty CHECK constraints, exactly like a manually-created card.
export const REQUIRED_COLUMNS = ["word", "translation"] as const;

// Content columns that map straight to a card column (everything but `tags`,
// which is handled via the join table). Blank optional cells become NULL.
export const CONTENT_COLUMNS = CSV_COLUMNS.filter((c) => c !== "tags");

// Per-column character limit, mirroring the manual card form (`cardContentShape`
// in lib/schemas/card.ts): word/translation/synonyms cap at TEXT_MAX, the six
// example columns at SENTENCE_MAX. Import enforces these so a bulk-imported card
// can never exceed what the form allows.
export const COLUMN_MAX_LENGTH: Record<
  (typeof CONTENT_COLUMNS)[number],
  number
> = {
  word: TEXT_MAX,
  translation: TEXT_MAX,
  synonym_1: TEXT_MAX,
  synonym_2: TEXT_MAX,
  example_1: SENTENCE_MAX,
  example_1_translation: SENTENCE_MAX,
  example_2: SENTENCE_MAX,
  example_2_translation: SENTENCE_MAX,
  example_3: SENTENCE_MAX,
  example_3_translation: SENTENCE_MAX,
};

// Example sentence/translation pairs. When one half is filled, the other is
// required — a lone sentence or lone translation is a row error. (Each half is
// still individually optional; the pairing only binds them together.)
export const EXAMPLE_PAIRS = [
  ["example_1", "example_1_translation"],
  ["example_2", "example_2_translation"],
  ["example_3", "example_3_translation"],
] as const;

export const TAGS_INDEX = CSV_COLUMNS.indexOf("tags");

// "example_1_translation" -> "example 1 translation" for friendly error copy.
export const columnLabel = (name: string) => name.replace(/_/g, " ");

// Normalize a row's raw `tags` cell into distinct, lowercased, non-empty names.
// Lowercasing makes the per-user `(user_id, name)` uniqueness case-insensitive,
// matching manual card entry; over-long names (beyond the DB check) are dropped.
export function normalizeTags(raw: string): string[] {
  const seen = new Set<string>();
  for (const part of raw.split(",")) {
    const name = part.trim().toLowerCase();
    if (name && name.length <= TAG_NAME_MAX) {
      seen.add(name);
    }
  }
  return [...seen];
}

// A row is "empty" when every cell is blank — a trailing newline or stray blank
// line. These are skipped silently (neither counted nor reported as an error).
export function isEmptyRow(cols: string[]): boolean {
  return cols.every((cell) => (cell ?? "").trim() === "");
}

// The duplicate-detection key for a word: trimmed, lowercased.
export const normalizeWordKey = (word: string) => word.trim().toLowerCase();
