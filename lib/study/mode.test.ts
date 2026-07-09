import { describe, expect, it } from "vitest";

import {
  DEFAULT_STUDY_MODE,
  parseStudyMode,
  STUDY_MODES,
} from "@/lib/study/mode";

describe("parseStudyMode", () => {
  it("accepts each known mode", () => {
    for (const mode of STUDY_MODES) {
      expect(parseStudyMode(mode)).toBe(mode);
    }
  });

  it("falls back to the default for unknown or missing values", () => {
    expect(parseStudyMode(undefined)).toBe(DEFAULT_STUDY_MODE);
    expect(parseStudyMode("")).toBe(DEFAULT_STUDY_MODE);
    expect(parseStudyMode("nonsense")).toBe(DEFAULT_STUDY_MODE);
  });

  it("falls back for a repeated query key (array)", () => {
    expect(parseStudyMode(["type", "flashcard"])).toBe(DEFAULT_STUDY_MODE);
  });
});
