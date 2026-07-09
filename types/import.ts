// CSV import result types. The importer allows partial success: valid rows are
// inserted even when others fail, and the summary reports each outcome. Row
// numbers are 1-based counting the header row, so the first data row is row 2.

/** A row skipped because its `word` already exists (in the deck or earlier in the file). */
export interface ImportSkip {
  row: number;
  word: string;
}

/** A row rejected for a missing required field, with a human-readable reason. */
export interface ImportRowError {
  row: number;
  message: string;
}

/** Outcome summary returned by a successful import run. */
export interface ImportSummary {
  added: number;
  skipped: ImportSkip[];
  errors: ImportRowError[];
}
