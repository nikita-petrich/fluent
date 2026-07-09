// Day-boundary helpers for the study engine. Spaced-repetition due dates are
// rounded to whole days, so "today" needs a defined start-of-day. Per the spec,
// day boundaries are computed against a single app-wide timezone constant for
// now; per-user timezones are a documented future refinement (overview
// open-question #5). Keeping the boundary logic here means switching to
// per-user tz later is a one-place change.
//
// Pure and I/O-free so it unit-tests directly.

// The timezone all day boundaries are computed against. UTC for now; the whole
// point of the constant is that this is the only line that changes when we move
// to per-user timezones.
export const APP_TIMEZONE = "UTC";

// Start-of-day (00:00:00.000) for the day that `now` falls on, in APP_TIMEZONE.
// With UTC this is simply midnight UTC of the same calendar day. `due_date` is
// computed from this so all of a day's reviews schedule against the same
// boundary regardless of the wall-clock time each review happened.
export function startOfToday(now: Date): Date {
  // UTC-based truncation. Intl-based zoning would go here if APP_TIMEZONE
  // becomes non-UTC.
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
}

// Add a whole number of days to a date, returning a new Date.
export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}
