"use server";

import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import type { Card } from "@/types/card";

// Postgres unique-violation code, raised by the `card_deck_id_word_key` index
// when a deck already holds the same word (case-insensitive, trimmed).
const UNIQUE_VIOLATION = "23505";

const TEXT_MAX = 200;
const SENTENCE_MAX = 500;
// Matches the DB `tag.name` length check.
const TAG_NAME_MAX = 50;

// A required, trimmed, non-empty text field with a length cap. Mirrors the DB
// non-empty CHECK constraints so client and server reject the same input.
const requiredText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `${label} must be ${max} characters or fewer.`);

// An optional trimmed text field: blank collapses to null so the column stays
// clean (and satisfies the non-empty CHECK, which passes on NULL).
const optionalText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be ${max} characters or fewer.`)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null));

// Shared content fields for create + edit. The form sends camelCase; DB columns
// are snake_case, mapped on write. Only `word` and `translation` are required;
// synonyms, examples, and tags are optional.
const cardContentShape = {
  word: requiredText("Word", TEXT_MAX),
  translation: requiredText("Translation", TEXT_MAX),
  synonym1: optionalText("Synonym 1", TEXT_MAX),
  synonym2: optionalText("Synonym 2", TEXT_MAX),
  example1: optionalText("Example 1", SENTENCE_MAX),
  example1Translation: optionalText("Example 1 translation", SENTENCE_MAX),
  example2: optionalText("Example 2", SENTENCE_MAX),
  example2Translation: optionalText("Example 2 translation", SENTENCE_MAX),
  example3: optionalText("Example 3", SENTENCE_MAX),
  example3Translation: optionalText("Example 3 translation", SENTENCE_MAX),
  // Chip input sends an array of tag names; normalized into distinct, lowercased
  // names below.
  tags: z.array(z.string()).optional().default([]),
};

const createCardSchema = z.object({
  deckId: z.string().uuid(),
  ...cardContentShape,
});

const updateCardSchema = z.object({
  id: z.string().uuid(),
  deckId: z.string().uuid(),
  ...cardContentShape,
});

const deleteCardSchema = z.object({
  id: z.string().uuid(),
  deckId: z.string().uuid(),
});

export type CreateCardInput = z.input<typeof createCardSchema>;
export type UpdateCardInput = z.input<typeof updateCardSchema>;

// `field` lets the caller surface a server-side error (e.g. a duplicate word)
// inline on the offending field instead of only as a toast.
export type CardResult =
  | { success: true; data: Card }
  | { success: false; error: string; field?: "word" };

export type DeleteCardResult =
  | { success: true }
  | { success: false; error: string };

// Normalize the tag names into distinct, lowercased, non-empty values. Lower-
// casing is what makes the per-user `(user_id, name)` uniqueness effectively
// case-insensitive, so "Travel" and "travel" collapse to one tag. Over-long
// names (beyond the DB check) are dropped defensively.
function normalizeTags(names: string[]): string[] {
  const seen = new Set<string>();
  for (const raw of names) {
    const name = raw.trim().toLowerCase();
    if (name && name.length <= TAG_NAME_MAX) {
      seen.add(name);
    }
  }
  return [...seen];
}

// Map validated camelCase content fields to the snake_case DB columns. Values
// are already trimmed by Zod.
function toCardColumns(data: z.infer<typeof createCardSchema>) {
  return {
    word: data.word,
    translation: data.translation,
    synonym_1: data.synonym1,
    synonym_2: data.synonym2,
    example_1: data.example1,
    example_1_translation: data.example1Translation,
    example_2: data.example2,
    example_2_translation: data.example2Translation,
    example_3: data.example3,
    example_3_translation: data.example3Translation,
  };
}

/**
 * Reconcile a card's tag links to exactly `tagNames`: upsert the tags for the
 * user, then add missing `card_tag` links and remove dropped ones. Throws on
 * any DB error so the calling action can roll its result into a failure.
 */
async function syncCardTags(
  supabase: SupabaseClient,
  userId: string,
  cardId: string,
  tagNames: string[],
): Promise<void> {
  let desiredTagIds: string[] = [];

  if (tagNames.length > 0) {
    // Insert any tags that don't exist yet for this user; existing ones are
    // left untouched (ON CONFLICT DO NOTHING via ignoreDuplicates).
    const { error: upsertError } = await supabase
      .from("tag")
      .upsert(
        tagNames.map((name) => ({ user_id: userId, name })),
        { onConflict: "user_id,name", ignoreDuplicates: true },
      );
    if (upsertError) throw upsertError;

    // Resolve the (now guaranteed to exist) tag rows to their ids.
    const { data: tagRows, error: selectError } = await supabase
      .from("tag")
      .select("id")
      .eq("user_id", userId)
      .in("name", tagNames);
    if (selectError) throw selectError;

    desiredTagIds = (tagRows ?? []).map((row) => row.id as string);
  }

  const { data: currentLinks, error: linksError } = await supabase
    .from("card_tag")
    .select("tag_id")
    .eq("card_id", cardId);
  if (linksError) throw linksError;

  const currentIds = new Set((currentLinks ?? []).map((l) => l.tag_id as string));
  const desiredIds = new Set(desiredTagIds);

  const toAdd = desiredTagIds.filter((id) => !currentIds.has(id));
  if (toAdd.length > 0) {
    const { error } = await supabase
      .from("card_tag")
      .insert(toAdd.map((tag_id) => ({ card_id: cardId, tag_id })));
    if (error) throw error;
  }

  const toRemove = [...currentIds].filter((id) => !desiredIds.has(id));
  if (toRemove.length > 0) {
    const { error } = await supabase
      .from("card_tag")
      .delete()
      .eq("card_id", cardId)
      .in("tag_id", toRemove);
    if (error) throw error;
  }
}

// Revalidate both the deck detail page (the card list) and the vocabulary grid
// (its progress counts), which both change on any card mutation.
function revalidateCardViews(deckId: string) {
  revalidatePath(`/vocabulary/decks/${deckId}`);
  revalidatePath("/vocabulary");
}

/**
 * Create a card in one of the current user's decks. RLS independently enforces
 * that the caller owns the target deck, so a foreign `deckId` inserts nothing.
 */
export async function createCard(input: CreateCardInput): Promise<CardResult> {
  const parsed = createCardSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input.",
    };
  }

  try {
    const supabase = await createClient();

    const { data: claimsData } = await supabase.auth.getClaims();
    const claims = claimsData?.claims;
    if (!claims?.sub) {
      return { success: false, error: "You must be signed in to add a card." };
    }

    const { data: card, error } = await supabase
      .from("card")
      .insert({ deck_id: parsed.data.deckId, ...toCardColumns(parsed.data) })
      .select()
      .single();

    if (error) {
      if (error.code === UNIQUE_VIOLATION) {
        return {
          success: false,
          error: "A card with this word already exists in this deck.",
          field: "word",
        };
      }
      console.error("createCard: failed to insert card row", error);
      return { success: false, error: "Could not add the card. Please try again." };
    }

    await syncCardTags(supabase, claims.sub, card.id, normalizeTags(parsed.data.tags));

    revalidateCardViews(parsed.data.deckId);
    return { success: true, data: card as Card };
  } catch (error) {
    console.error("createCard: unexpected error", error);
    return { success: false, error: "Something went wrong. Please try again." };
  }
}

/**
 * Update one of the current user's cards. RLS scopes the update to cards in
 * decks the caller owns, so a mismatched id simply matches no rows.
 */
export async function updateCard(input: UpdateCardInput): Promise<CardResult> {
  const parsed = updateCardSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input.",
    };
  }

  try {
    const supabase = await createClient();

    const { data: claimsData } = await supabase.auth.getClaims();
    const claims = claimsData?.claims;
    if (!claims?.sub) {
      return { success: false, error: "You must be signed in to edit a card." };
    }

    const { data: card, error } = await supabase
      .from("card")
      .update({ ...toCardColumns(parsed.data), updated_at: new Date().toISOString() })
      .eq("id", parsed.data.id)
      .select()
      .maybeSingle();

    if (error) {
      if (error.code === UNIQUE_VIOLATION) {
        return {
          success: false,
          error: "A card with this word already exists in this deck.",
          field: "word",
        };
      }
      console.error("updateCard: failed to update card row", error);
      return { success: false, error: "Could not update the card. Please try again." };
    }
    if (!card) {
      return { success: false, error: "Card not found." };
    }

    await syncCardTags(supabase, claims.sub, card.id, normalizeTags(parsed.data.tags));

    revalidateCardViews(parsed.data.deckId);
    return { success: true, data: card as Card };
  } catch (error) {
    console.error("updateCard: unexpected error", error);
    return { success: false, error: "Something went wrong. Please try again." };
  }
}

/**
 * Delete one of the current user's cards. RLS restricts the delete to cards in
 * decks the caller owns; `card_tag` links cascade away with the row.
 */
export async function deleteCard(
  input: z.input<typeof deleteCardSchema>,
): Promise<DeleteCardResult> {
  const parsed = deleteCardSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Invalid input." };
  }

  try {
    const supabase = await createClient();

    const { data: claimsData } = await supabase.auth.getClaims();
    const claims = claimsData?.claims;
    if (!claims?.sub) {
      return { success: false, error: "You must be signed in to delete a card." };
    }

    const { error } = await supabase.from("card").delete().eq("id", parsed.data.id);

    if (error) {
      console.error("deleteCard: failed to delete card row", error);
      return { success: false, error: "Could not delete the card. Please try again." };
    }

    revalidateCardViews(parsed.data.deckId);
    return { success: true };
  } catch (error) {
    console.error("deleteCard: unexpected error", error);
    return { success: false, error: "Something went wrong. Please try again." };
  }
}
