// Language types. Hand-written (no Supabase CLI `gen types` in this
// environment). `Language` mirrors a `public.language` row: an ISO 639-1
// two-letter `code` (the value decks store) plus its English `name` (shown in
// the pickers and resolved for display).

export interface Language {
  code: string;
  name: string;
}
