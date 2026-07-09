// Card types. Hand-written (no Supabase CLI `gen types` in this environment).
// `Card` mirrors a `public.card` row (snake_case) per the locked naming
// convention. Spaced-repetition state lives on the card but is inert until the
// study engine (step 4); `interval_days` is named for its unit (and avoids the
// reserved word `interval`).

import type { Tag } from "@/types/tag";

export type CardStatus = "new" | "learning" | "mastered";

export interface Card {
  id: string;
  deck_id: string;
  // Only word + translation are required; synonyms and examples are optional.
  word: string;
  translation: string;
  synonym_1: string | null;
  synonym_2: string | null;
  example_1: string | null;
  example_1_translation: string | null;
  example_2: string | null;
  example_2_translation: string | null;
  example_3: string | null;
  example_3_translation: string | null;
  ease_factor: number;
  interval_days: number;
  repetitions: number;
  due_date: string;
  last_reviewed_at: string | null;
  status: CardStatus;
  created_at: string;
  updated_at: string;
}

// A card with its resolved tags, as rendered in the deck detail card list. Only
// the tag id + name are needed for display, so tags carry just those.
export interface CardWithTags extends Card {
  tags: Pick<Tag, "id" | "name">[];
}
