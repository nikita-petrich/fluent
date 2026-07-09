// Pure CSV-import helpers and constants, extracted from `actions/import.ts` so
// they can be unit-tested directly. A `"use server"` file may only export async
// functions, so this logic lives here (no directive) and the action imports it.

// Guardrails. The 1 MB cap mirrors the default Server Action body limit; the
// 500-row cap keeps a single synchronous action sufficient (no queue needed).
export const MAX_FILE_BYTES = 1024 * 1024;
export const MAX_DATA_ROWS = 500;
// Insert cards in chunks so one oversized statement never trips a limit.
export const INSERT_CHUNK = 200;
// Matches the DB `tag.name` length check; over-long tags are dropped defensively.
export const TAG_NAME_MAX = 50;

// The exact header contract (names AND order), snake_case — identical to the DB
// column names, so the CSV maps 1:1. Every column except `tags` is required on
// every row (a deliberately strict import; loosening is a future change).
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

export const REQUIRED_COLUMNS = CSV_COLUMNS.filter((c) => c !== "tags");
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
