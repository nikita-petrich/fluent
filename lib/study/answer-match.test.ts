import { describe, expect, it } from "vitest";

import {
  type AnswerTargets,
  isCorrect,
  normalizeAnswer,
} from "@/lib/study/answer-match";

// A representative card's accepted answers: a translation plus two synonyms.
const TARGETS: AnswerTargets = {
  translation: "house",
  synonym1: "home",
  synonym2: "dwelling",
};

describe("normalizeAnswer", () => {
  it("trims surrounding whitespace", () => {
    expect(normalizeAnswer("  house  ")).toBe("house");
  });

  it("lowercases", () => {
    expect(normalizeAnswer("HoUsE")).toBe("house");
  });

  it("strips diacritics", () => {
    expect(normalizeAnswer("café")).toBe("cafe");
    expect(normalizeAnswer("piñata")).toBe("pinata");
    expect(normalizeAnswer("naïve")).toBe("naive");
  });

  it("collapses internal whitespace to a single space", () => {
    expect(normalizeAnswer("a   lot   of   space")).toBe("a lot of space");
    expect(normalizeAnswer("tab\tand\nnewline")).toBe("tab and newline");
  });

  it("returns empty string for empty or whitespace-only input", () => {
    expect(normalizeAnswer("")).toBe("");
    expect(normalizeAnswer("   ")).toBe("");
  });
});

describe("isCorrect", () => {
  it("accepts an exact translation match", () => {
    expect(isCorrect("house", TARGETS)).toBe(true);
  });

  it("accepts case-insensitively", () => {
    expect(isCorrect("HOUSE", TARGETS)).toBe(true);
  });

  it("accepts with surrounding and collapsed internal whitespace", () => {
    expect(isCorrect("  house  ", TARGETS)).toBe(true);
    expect(
      isCorrect("a  lot", { translation: "a lot", synonym1: null, synonym2: null }),
    ).toBe(true);
  });

  it("accepts accent/diacritic variants in either direction", () => {
    const accented: AnswerTargets = {
      translation: "café",
      synonym1: null,
      synonym2: null,
    };
    expect(isCorrect("cafe", accented)).toBe(true);
    expect(
      isCorrect("café", { translation: "cafe", synonym1: null, synonym2: null }),
    ).toBe(true);
  });

  it("accepts either synonym", () => {
    expect(isCorrect("home", TARGETS)).toBe(true);
    expect(isCorrect("Dwelling", TARGETS)).toBe(true);
  });

  it("rejects a clearly wrong answer", () => {
    expect(isCorrect("car", TARGETS)).toBe(false);
    expect(isCorrect("hous", TARGETS)).toBe(false);
  });

  it("rejects empty or whitespace-only input", () => {
    expect(isCorrect("", TARGETS)).toBe(false);
    expect(isCorrect("   ", TARGETS)).toBe(false);
  });

  it("does not match an empty/whitespace-only target", () => {
    // A card with blank synonyms must not accept a blank answer via that slot.
    expect(
      isCorrect("", { translation: "x", synonym1: "  ", synonym2: null }),
    ).toBe(false);
  });
});
