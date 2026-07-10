// Pure display-formatting helpers. I/O-free so they unit-test directly.

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;

/**
 * A compact relative time like "just now", "5m ago", "3h ago", "2d ago", or
 * "3w ago" for a past instant. Anything four weeks or older falls back to an
 * absolute short date ("Jun 15, 2026"), since "12w ago" stops being readable.
 *
 * @param date the instant to describe (past relative to `now`).
 * @param now reference "now"; the caller passes `new Date()`.
 */
export function formatRelativeTime(date: Date, now: Date): string {
  const diff = now.getTime() - date.getTime();

  if (diff < MINUTE) return "just now";
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)}m ago`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)}h ago`;
  if (diff < WEEK) return `${Math.floor(diff / DAY)}d ago`;
  if (diff < 4 * WEEK) return `${Math.floor(diff / WEEK)}w ago`;

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}
