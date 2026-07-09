"use server";

import { revalidatePath } from "next/cache";
import Papa from "papaparse";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import type { ImportRowError, ImportSkip, ImportSummary } from "@/types/import";

// Guardrails. The 1 MB cap mirrors the default Server Action body limit; the
// 500-row cap keeps a single synchronous action sufficient (no queue needed).
const MAX_FILE_BYTES = 1024 * 1024;
const MAX_DATA_ROWS = 500;
// Insert cards in chunks so one oversized statement never trips a limit.
const INSERT_CHUNK = 200;
// Matches the DB `tag.name` length check; over-long tags are dropped defensively.
const TAG_NAME_MAX = 50;

// The exact header contract (names AND order), snake_case — identical to the DB
// column names, so the CSV maps 1:1. Every column except `tags` is required on
// every row (a deliberately strict import; loosening is a future change).
const CSV_COLUMNS = [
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

const REQUIRED_COLUMNS = CSV_COLUMNS.filter((c) => c !== "tags");
const TAGS_INDEX = CSV_COLUMNS.indexOf("tags");

// "example_1_translation" -> "example 1 translation" for friendly error copy.
const columnLabel = (name: string) => name.replace(/_/g, " ");

const importSchema = z.object({ deckId: z.string().uuid() });

export type ImportResult =
  | { success: true; data: ImportSummary }
  | { success: false; error: string };

// Normalize a row's raw `tags` cell into distinct, lowercased, non-empty names.
// Lowercasing makes the per-user `(user_id, name)` uniqueness case-insensitive,
// matching manual card entry; over-long names (beyond the DB check) are dropped.
function normalizeTags(raw: string): string[] {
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
function isEmptyRow(cols: string[]): boolean {
  return cols.every((cell) => (cell ?? "").trim() === "");
}

const key = (word: string) => word.trim().toLowerCase();

// A valid, insert-ready row plus the metadata needed to link its tags afterward.
interface PreparedCard {
  word: string;
  tags: string[];
  columns: Record<string, string>;
}

/**
 * Bulk-import cards into a deck from an uploaded CSV. Validates ownership, size,
 * row cap, and the exact header; then processes rows independently — missing
 * required fields become errors, duplicate words are skipped, and valid rows are
 * batch-inserted. Partial success is intentional: the summary reports
 * added / skipped / errors. Returns `{ success, data, error }`.
 */
export async function importCards(formData: FormData): Promise<ImportResult> {
  const parsed = importSchema.safeParse({ deckId: formData.get("deckId") });
  if (!parsed.success) {
    return { success: false, error: "Invalid deck." };
  }
  const { deckId } = parsed.data;

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { success: false, error: "Please choose a CSV file to import." };
  }
  if (file.size > MAX_FILE_BYTES) {
    return { success: false, error: "That file is too large (max 1 MB)." };
  }
  const isCsv =
    file.name.toLowerCase().endsWith(".csv") ||
    file.type === "text/csv" ||
    file.type === "application/vnd.ms-excel";
  if (!isCsv) {
    return { success: false, error: "That file is not a .csv file." };
  }

  try {
    const supabase = await createClient();

    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims?.sub;
    if (!userId) {
      return { success: false, error: "You must be signed in to import cards." };
    }

    // RLS scopes this to decks the user owns, so a foreign id yields no row.
    const { data: deck } = await supabase
      .from("deck")
      .select("id")
      .eq("id", deckId)
      .maybeSingle();
    if (!deck) {
      return { success: false, error: "Deck not found." };
    }

    // Strip a UTF-8 BOM so the first header cell compares cleanly.
    const text = (await file.text()).replace(/^\uFEFF/, "");

    const { data: rows } = Papa.parse<string[]>(text, {
      skipEmptyLines: false,
    });

    if (rows.length === 0) {
      return { success: false, error: "The file is empty." };
    }

    // ── Header validation: exact names and order, else the whole file is out. ──
    const header = rows[0].map((cell) => (cell ?? "").trim());
    const headerOk =
      header.length === CSV_COLUMNS.length &&
      CSV_COLUMNS.every((name, i) => header[i] === name);
    if (!headerOk) {
      return {
        success: false,
        error: `The header row must be exactly: ${CSV_COLUMNS.join(", ")}`,
      };
    }

    // Data rows carry their 1-based file row number (header is row 1). Blank
    // rows are dropped here so they neither count toward the cap nor error.
    const dataRows = rows
      .slice(1)
      .map((cols, i) => ({ cols, row: i + 2 }))
      .filter((entry) => !isEmptyRow(entry.cols));

    if (dataRows.length === 0) {
      return { success: false, error: "The file has no data rows." };
    }
    if (dataRows.length > MAX_DATA_ROWS) {
      return {
        success: false,
        error: `Too many rows (${dataRows.length}). Import at most ${MAX_DATA_ROWS} at a time.`,
      };
    }

    // Existing words in the deck seed the duplicate set; valid rows are added to
    // it as we go, so duplicates are caught against the deck AND earlier rows.
    const { data: existing, error: existingError } = await supabase
      .from("card")
      .select("word")
      .eq("deck_id", deckId);
    if (existingError) throw existingError;

    const seenWords = new Set((existing ?? []).map((c) => key(c.word as string)));

    const errors: ImportRowError[] = [];
    const skipped: ImportSkip[] = [];
    const prepared: PreparedCard[] = [];

    for (const { cols, row } of dataRows) {
      // First missing required field wins the row's error message.
      const missing = REQUIRED_COLUMNS.find((name) => {
        const idx = CSV_COLUMNS.indexOf(name);
        return (cols[idx] ?? "").trim() === "";
      });
      if (missing) {
        errors.push({
          row,
          message: `Missing required column "${columnLabel(missing)}".`,
        });
        continue;
      }

      const word = (cols[0] ?? "").trim();
      const wordKey = key(word);
      if (seenWords.has(wordKey)) {
        skipped.push({ row, word });
        continue;
      }
      seenWords.add(wordKey);

      const columns: Record<string, string> = { deck_id: deckId };
      for (const name of REQUIRED_COLUMNS) {
        columns[name] = (cols[CSV_COLUMNS.indexOf(name)] ?? "").trim();
      }

      prepared.push({
        word,
        tags: normalizeTags(cols[TAGS_INDEX] ?? ""),
        columns,
      });
    }

    let added = 0;
    if (prepared.length > 0) {
      added = await insertPreparedCards(supabase, userId, deckId, prepared);
    }

    if (added > 0) {
      revalidatePath(`/vocabulary/decks/${deckId}`);
      revalidatePath("/vocabulary");
    }

    return { success: true, data: { added, skipped, errors } };
  } catch (error) {
    console.error("importCards: unexpected error", error);
    return {
      success: false,
      error: "Something went wrong during import. Please try again.",
    };
  }
}

/**
 * Batch-insert the prepared cards (chunked), then upsert all referenced tags
 * once and wire up the `card_tag` links. Returns the number of cards inserted.
 * Throws on any DB error so the caller reports a failure.
 */
async function insertPreparedCards(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  deckId: string,
  prepared: PreparedCard[],
): Promise<number> {
  // Insert cards in chunks; collect the new ids keyed by word for tag linking.
  const idByWord = new Map<string, string>();
  for (let i = 0; i < prepared.length; i += INSERT_CHUNK) {
    const chunk = prepared.slice(i, i + INSERT_CHUNK);
    const { data: inserted, error } = await supabase
      .from("card")
      .insert(chunk.map((c) => c.columns))
      .select("id, word");
    if (error) throw error;
    for (const rowCard of inserted ?? []) {
      idByWord.set(key(rowCard.word as string), rowCard.id as string);
    }
  }

  // Upsert every referenced tag once for this user, then resolve their ids.
  const allTagNames = [...new Set(prepared.flatMap((c) => c.tags))];
  const tagIdByName = new Map<string, string>();
  if (allTagNames.length > 0) {
    const { error: upsertError } = await supabase
      .from("tag")
      .upsert(
        allTagNames.map((name) => ({ user_id: userId, name })),
        { onConflict: "user_id,name", ignoreDuplicates: true },
      );
    if (upsertError) throw upsertError;

    const { data: tagRows, error: tagError } = await supabase
      .from("tag")
      .select("id, name")
      .eq("user_id", userId)
      .in("name", allTagNames);
    if (tagError) throw tagError;

    for (const tag of tagRows ?? []) {
      tagIdByName.set(tag.name as string, tag.id as string);
    }
  }

  // Build and insert the card_tag links (chunked as well).
  const links: { card_id: string; tag_id: string }[] = [];
  for (const card of prepared) {
    const cardId = idByWord.get(key(card.word));
    if (!cardId) continue;
    for (const name of card.tags) {
      const tagId = tagIdByName.get(name);
      if (tagId) links.push({ card_id: cardId, tag_id: tagId });
    }
  }

  for (let i = 0; i < links.length; i += INSERT_CHUNK) {
    const { error } = await supabase
      .from("card_tag")
      .insert(links.slice(i, i + INSERT_CHUNK));
    if (error) throw error;
  }

  return idByWord.size;
}
