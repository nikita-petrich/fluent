import { describe, expect, it } from "vitest";

import { formatRelativeTime } from "@/lib/format";

const NOW = new Date("2026-07-09T12:00:00Z");

describe("formatRelativeTime", () => {
  it("says 'just now' under a minute", () => {
    expect(formatRelativeTime(new Date("2026-07-09T11:59:30Z"), NOW)).toBe(
      "just now",
    );
  });

  it("formats minutes", () => {
    expect(formatRelativeTime(new Date("2026-07-09T11:55:00Z"), NOW)).toBe(
      "5m ago",
    );
  });

  it("formats hours", () => {
    expect(formatRelativeTime(new Date("2026-07-09T09:00:00Z"), NOW)).toBe(
      "3h ago",
    );
  });

  it("formats days", () => {
    expect(formatRelativeTime(new Date("2026-07-07T12:00:00Z"), NOW)).toBe(
      "2d ago",
    );
  });

  it("formats weeks", () => {
    expect(formatRelativeTime(new Date("2026-06-25T12:00:00Z"), NOW)).toBe(
      "2w ago",
    );
  });

  it("falls back to an absolute date at four weeks or older", () => {
    expect(formatRelativeTime(new Date("2026-06-01T12:00:00Z"), NOW)).toBe(
      "Jun 1, 2026",
    );
  });
});
