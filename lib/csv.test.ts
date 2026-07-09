import { describe, expect, it } from "vitest";

import {
  columnLabel,
  CSV_COLUMNS,
  isEmptyRow,
  normalizeTags,
  normalizeWordKey,
  REQUIRED_COLUMNS,
  TAGS_INDEX,
} from "@/lib/csv";

describe("normalizeTags", () => {
  it("splits on commas, trims, and lowercases", () => {
    expect(normalizeTags("Travel, Food ,  Verbs")).toEqual([
      "travel",
      "food",
      "verbs",
    ]);
  });

  it("dedupes case-insensitively and drops empties", () => {
    expect(normalizeTags("travel,Travel,, ,TRAVEL")).toEqual(["travel"]);
  });

  it("drops names longer than 50 characters", () => {
    const long = "x".repeat(51);
    expect(normalizeTags(`ok,${long}`)).toEqual(["ok"]);
  });

  it("returns an empty array for a blank cell", () => {
    expect(normalizeTags("")).toEqual([]);
    expect(normalizeTags("   ")).toEqual([]);
  });
});

describe("isEmptyRow", () => {
  it("is true when every cell is blank or whitespace", () => {
    expect(isEmptyRow(["", "  ", ""])).toBe(true);
  });

  it("is false when any cell has content", () => {
    expect(isEmptyRow(["", "hola", ""])).toBe(false);
  });
});

describe("columnLabel", () => {
  it("turns snake_case into space-separated words", () => {
    expect(columnLabel("example_1_translation")).toBe("example 1 translation");
    expect(columnLabel("word")).toBe("word");
  });
});

describe("normalizeWordKey", () => {
  it("trims and lowercases for duplicate detection", () => {
    expect(normalizeWordKey("  Hola  ")).toBe("hola");
    expect(normalizeWordKey("HOLA")).toBe(normalizeWordKey("hola"));
  });
});

describe("column contract", () => {
  it("has 11 columns with tags last", () => {
    expect(CSV_COLUMNS).toHaveLength(11);
    expect(CSV_COLUMNS[TAGS_INDEX]).toBe("tags");
  });

  it("requires every column except tags", () => {
    expect(REQUIRED_COLUMNS).toHaveLength(10);
    expect(REQUIRED_COLUMNS).not.toContain("tags");
  });
});
