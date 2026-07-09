import { describe, expect, it } from "vitest";

import { createDeckSchema, languagesDiffer } from "@/lib/schemas/deck";

describe("languagesDiffer", () => {
  it("is true when source and target differ", () => {
    expect(languagesDiffer({ sourceLanguage: "en", targetLanguage: "es" })).toBe(
      true,
    );
  });

  it("is false when they match (case-insensitive)", () => {
    expect(languagesDiffer({ sourceLanguage: "EN", targetLanguage: "en" })).toBe(
      false,
    );
  });
});

describe("createDeckSchema", () => {
  it("rejects identical source and target languages", () => {
    const result = createDeckSchema.safeParse({
      name: "Spanish A1",
      sourceLanguage: "es",
      targetLanguage: "es",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe(
        "Source and target languages must be different.",
      );
    }
  });

  it("accepts a valid deck and nulls a blank description", () => {
    const result = createDeckSchema.safeParse({
      name: "Spanish A1",
      sourceLanguage: "en",
      targetLanguage: "es",
      description: "   ",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.description).toBeNull();
    }
  });
});
