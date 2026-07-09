// Deck types. Hand-written for now — there is no Supabase CLI in this
// environment to `gen types`. `Deck` mirrors a `public.deck` DB row
// (snake_case) per the locked naming convention. This is the first
// vocabulary-module table; cards land in step 2.

export interface Deck {
  id: string;
  user_id: string;
  name: string;
  source_language: string;
  target_language: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}
