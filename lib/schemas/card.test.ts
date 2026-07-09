import { describe, expect, it } from "vitest";

import {
  createCardSchema,
  normalizeTags,
  toCardColumns,
} from "@/lib/schemas/card";

const DECK_ID = "11111111-1111-4111-8111-111111111111";

describe("createCardSchema", () => {
  it("accepts a minimal card (word + translation only)", () => {
    const result = createCardSchema.safeParse({
      deckId: DECK_ID,
      word: "  hola  ",
      translation: "hello",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      // trimmed by the schema
      expect(result.data.word).toBe("hola");
      // blank optionals default to null
      expect(result.data.synonym1).toBeNull();
      expect(result.data.example1).toBeNull();
      expect(result.data.tags).toEqual([]);
    }
  });

  it("collapses blank optional fields to null", () => {
    const result = createCardSchema.safeParse({
      deckId: DECK_ID,
      word: "hola",
      translation: "hello",
      synonym1: "   ",
      example1: "",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.synonym1).toBeNull();
      expect(result.data.example1).toBeNull();
    }
  });

  it("rejects a missing required word", () => {
    const result = createCardSchema.safeParse({
      deckId: DECK_ID,
      word: "   ",
      translation: "hello",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("Word is required.");
    }
  });

  it("rejects an over-long translation", () => {
    const result = createCardSchema.safeParse({
      deckId: DECK_ID,
      word: "hola",
      translation: "x".repeat(201),
    });
    expect(result.success).toBe(false);
  });

  it("rejects a non-uuid deckId", () => {
    const result = createCardSchema.safeParse({
      deckId: "not-a-uuid",
      word: "hola",
      translation: "hello",
    });
    expect(result.success).toBe(false);
  });
});

describe("normalizeTags", () => {
  it("trims, lowercases, and dedupes an array of names", () => {
    expect(normalizeTags(["Travel", " travel ", "Food", ""])).toEqual([
      "travel",
      "food",
    ]);
  });

  it("drops names longer than 50 characters", () => {
    expect(normalizeTags(["ok", "y".repeat(51)])).toEqual(["ok"]);
  });
});

describe("toCardColumns", () => {
  it("maps camelCase content fields to snake_case columns", () => {
    const parsed = createCardSchema.parse({
      deckId: DECK_ID,
      word: "hola",
      translation: "hello",
      synonym1: "buenas",
      example1: "Hola, mundo",
      example1Translation: "Hello, world",
    });

    expect(toCardColumns(parsed)).toEqual({
      word: "hola",
      translation: "hello",
      synonym_1: "buenas",
      synonym_2: null,
      example_1: "Hola, mundo",
      example_1_translation: "Hello, world",
      example_2: null,
      example_2_translation: null,
      example_3: null,
      example_3_translation: null,
    });
  });
});
