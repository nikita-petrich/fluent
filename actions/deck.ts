"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import {
  type CreateDeckInput,
  createDeckSchema,
  deleteDeckSchema,
  type UpdateDeckInput,
  updateDeckSchema,
} from "@/lib/schemas/deck";
import { createClient } from "@/lib/supabase/server";
import type { Deck } from "@/types/deck";

export type { CreateDeckInput, UpdateDeckInput };

export type DeckResult =
  | { success: true; data: Deck }
  | { success: false; error: string };

export type DeleteDeckResult =
  | { success: true }
  | { success: false; error: string };

/**
 * Create a deck owned by the current user. The owner id is resolved from the
 * verified session claims (never the client); RLS independently enforces that a
 * user can only insert rows for themselves.
 */
export async function createDeck(input: CreateDeckInput): Promise<DeckResult> {
  const parsed = createDeckSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input.",
    };
  }

  try {
    const supabase = await createClient();

    const { data } = await supabase.auth.getClaims();
    const claims = data?.claims;
    if (!claims?.sub) {
      return { success: false, error: "You must be signed in to create a deck." };
    }

    const { data: deck, error } = await supabase
      .from("deck")
      .insert({
        user_id: claims.sub,
        name: parsed.data.name,
        source_language: parsed.data.sourceLanguage,
        target_language: parsed.data.targetLanguage,
        description: parsed.data.description,
      })
      .select()
      .single();

    if (error) {
      console.error("createDeck: failed to insert deck row", error);
      return { success: false, error: "Could not create the deck. Please try again." };
    }

    revalidatePath("/vocabulary");
    return { success: true, data: deck as Deck };
  } catch {
    return { success: false, error: "Something went wrong. Please try again." };
  }
}

/**
 * Update one of the current user's decks. RLS scopes the update to rows the
 * caller owns, so a mismatched id simply matches no rows.
 */
export async function updateDeck(input: UpdateDeckInput): Promise<DeckResult> {
  const parsed = updateDeckSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input.",
    };
  }

  try {
    const supabase = await createClient();

    const { data } = await supabase.auth.getClaims();
    const claims = data?.claims;
    if (!claims?.sub) {
      return { success: false, error: "You must be signed in to edit a deck." };
    }

    const { data: deck, error } = await supabase
      .from("deck")
      .update({
        name: parsed.data.name,
        source_language: parsed.data.sourceLanguage,
        target_language: parsed.data.targetLanguage,
        description: parsed.data.description,
        updated_at: new Date().toISOString(),
      })
      .eq("id", parsed.data.id)
      .select()
      .maybeSingle();

    if (error) {
      console.error("updateDeck: failed to update deck row", error);
      return { success: false, error: "Could not update the deck. Please try again." };
    }
    if (!deck) {
      return { success: false, error: "Deck not found." };
    }

    revalidatePath("/vocabulary");
    return { success: true, data: deck as Deck };
  } catch {
    return { success: false, error: "Something went wrong. Please try again." };
  }
}

/**
 * Delete one of the current user's decks. RLS restricts the delete to rows the
 * caller owns. Cards will cascade once the `card` table lands in step 2.
 */
export async function deleteDeck(
  input: z.input<typeof deleteDeckSchema>,
): Promise<DeleteDeckResult> {
  const parsed = deleteDeckSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Invalid input." };
  }

  try {
    const supabase = await createClient();

    const { data } = await supabase.auth.getClaims();
    const claims = data?.claims;
    if (!claims?.sub) {
      return { success: false, error: "You must be signed in to delete a deck." };
    }

    const { error } = await supabase
      .from("deck")
      .delete()
      .eq("id", parsed.data.id);

    if (error) {
      console.error("deleteDeck: failed to delete deck row", error);
      return { success: false, error: "Could not delete the deck. Please try again." };
    }

    revalidatePath("/vocabulary");
    return { success: true };
  } catch {
    return { success: false, error: "Something went wrong. Please try again." };
  }
}
