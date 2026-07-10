import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { importCards } from "@/actions/import";
import { createClient } from "@/lib/supabase/server";
import {
  createMockSupabase,
  type MockConfig,
} from "@/tests/helpers/supabase-mock";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

const DECK_ID = "11111111-1111-4111-8111-111111111111";

const HEADER =
  "word,translation,synonym_1,synonym_2,example_1,example_1_translation,example_2,example_2_translation,example_3,example_3_translation,tags";

// A fully-populated valid row. Only `word` and `translation` are required;
// the rest are filled here so the row is unambiguously valid.
function validRow(word: string, translation: string, tags = ""): string {
  return `${word},${translation},s1,s2,e1,e1t,e2,e2t,e3,e3t,${tags}`;
}

// A minimal valid row: only word + translation, every optional column blank.
function minimalRow(word: string, translation: string): string {
  return `${word},${translation},,,,,,,,,`;
}

function csv(...rows: string[]): string {
  return [HEADER, ...rows].join("\n");
}

function formDataFor(
  content: string,
  { deckId = DECK_ID, filename = "cards.csv", type = "text/csv" } = {},
): FormData {
  const fd = new FormData();
  fd.set("deckId", deckId);
  fd.set("file", new File([content], filename, { type }));
  return fd;
}

function useSupabase(config: MockConfig) {
  vi.mocked(createClient).mockResolvedValue(createMockSupabase(config).client);
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("importCards", () => {
  it("rejects a non-csv file", async () => {
    useSupabase({});
    const fd = formDataFor(csv(validRow("hola", "hello")), {
      filename: "cards.txt",
      type: "text/plain",
    });

    const result = await importCards(fd);
    expect(result).toEqual({
      success: false,
      error: "That file is not a .csv file.",
    });
  });

  it("rejects an unauthenticated request", async () => {
    useSupabase({ claims: null });

    const result = await importCards(formDataFor(csv(validRow("hola", "hello"))));
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toMatch(/signed in/i);
    }
  });

  it("rejects a file with a bad header", async () => {
    useSupabase({ tables: { deck: [{ data: { id: DECK_ID }, error: null }] } });
    const bad = ["word,translation", "hola,hello"].join("\n");

    const result = await importCards(formDataFor(bad));
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toMatch(/header row must be exactly/i);
    }
  });

  it("adds valid rows and revalidates", async () => {
    useSupabase({
      tables: {
        deck: [{ data: { id: DECK_ID }, error: null }],
        card: [
          { data: [], error: null }, // existing words
          {
            data: [
              { id: "c1", word: "hola" },
              { id: "c2", word: "gato" },
            ],
            error: null,
          }, // inserted chunk
        ],
      },
    });

    const result = await importCards(
      formDataFor(csv(validRow("hola", "hello"), validRow("gato", "cat"))),
    );

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.added).toBe(2);
      expect(result.data.skipped).toEqual([]);
      expect(result.data.errors).toEqual([]);
    }
    expect(revalidatePath).toHaveBeenCalledWith(`/vocabulary/decks/${DECK_ID}`);
    expect(revalidatePath).toHaveBeenCalledWith("/vocabulary");
  });

  it("links tags for a valid row", async () => {
    useSupabase({
      tables: {
        deck: [{ data: { id: DECK_ID }, error: null }],
        card: [
          { data: [], error: null },
          { data: [{ id: "c1", word: "hola" }], error: null },
        ],
        tag: [
          { data: null, error: null }, // upsert
          {
            data: [
              { id: "t1", name: "travel" },
              { id: "t2", name: "food" },
            ],
            error: null,
          }, // resolve ids
        ],
        card_tag: [{ data: null, error: null }], // link insert
      },
    });

    const result = await importCards(
      formDataFor(csv(validRow("hola", "hello", "travel, food"))),
    );

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.added).toBe(1);
    }
  });

  it("reports a missing required field with its row number and column", async () => {
    useSupabase({
      tables: {
        deck: [{ data: { id: DECK_ID }, error: null }],
        card: [{ data: [], error: null }],
      },
    });
    // translation is blank -> row 2 error.
    const row = "perro,,,,,,,,,,";

    const result = await importCards(formDataFor(csv(row)));

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.added).toBe(0);
      expect(result.data.errors).toHaveLength(1);
      expect(result.data.errors[0]).toEqual({
        row: 2,
        message: 'Missing required column "translation".',
      });
    }
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("adds a row with only word and translation (optional fields blank)", async () => {
    useSupabase({
      tables: {
        deck: [{ data: { id: DECK_ID }, error: null }],
        card: [
          { data: [], error: null }, // existing words
          { data: [{ id: "c1", word: "perro" }], error: null }, // inserted
        ],
      },
    });

    const result = await importCards(
      formDataFor(csv(minimalRow("perro", "dog"))),
    );

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.added).toBe(1);
      expect(result.data.errors).toEqual([]);
      expect(result.data.skipped).toEqual([]);
    }
  });

  it("errors when an example sentence has no translation (and vice-versa)", async () => {
    useSupabase({
      tables: {
        deck: [{ data: { id: DECK_ID }, error: null }],
        card: [{ data: [], error: null }],
      },
    });
    // Row 2: example_1 set, its translation blank. Row 3: the reverse.
    const rowMissingTranslation = "perro,dog,,,Hola,,,,,,";
    const rowMissingSentence = "gato,cat,,,,Hello,,,,,";

    const result = await importCards(
      formDataFor(csv(rowMissingTranslation, rowMissingSentence)),
    );

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.added).toBe(0);
      expect(result.data.errors).toEqual([
        {
          row: 2,
          message:
            'Column "example 1 translation" is required when "example 1" is set.',
        },
        {
          row: 3,
          message:
            'Column "example 1" is required when "example 1 translation" is set.',
        },
      ]);
    }
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("errors when a cell exceeds its column character limit", async () => {
    useSupabase({
      tables: {
        deck: [{ data: { id: DECK_ID }, error: null }],
        card: [{ data: [], error: null }],
      },
    });
    // word capped at 200, example_1 (+ its translation) at 500.
    const longWord = "a".repeat(201);
    const longExample = "b".repeat(501);
    const rowLongWord = `${longWord},dog,,,,,,,,,`;
    const rowLongExample = `gato,cat,,,${longExample},trans,,,,,`;

    const result = await importCards(
      formDataFor(csv(rowLongWord, rowLongExample)),
    );

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.added).toBe(0);
      expect(result.data.errors).toEqual([
        { row: 2, message: 'Column "word" exceeds 200 characters.' },
        { row: 3, message: 'Column "example 1" exceeds 500 characters.' },
      ]);
    }
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("skips a duplicate word appearing earlier in the same file", async () => {
    useSupabase({
      tables: {
        deck: [{ data: { id: DECK_ID }, error: null }],
        card: [
          { data: [], error: null }, // no existing words
          { data: [{ id: "c1", word: "hola" }], error: null }, // one insert
        ],
      },
    });

    const result = await importCards(
      formDataFor(csv(validRow("hola", "hello"), validRow("Hola", "hi"))),
    );

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.added).toBe(1);
      expect(result.data.skipped).toEqual([{ row: 3, word: "Hola" }]);
    }
  });
});
