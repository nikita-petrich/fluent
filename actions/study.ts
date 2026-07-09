"use server";

import { revalidatePath } from "next/cache";

import {
  endStudySessionSchema,
  reviewCardSchema,
  startStudySessionSchema,
  type StartStudySessionInput,
} from "@/lib/schemas/study";
import { RATINGS, schedule, type SrState } from "@/lib/study/sm2";
import { createClient } from "@/lib/supabase/server";
import type { CardStatus } from "@/types/card";

export type StartStudySessionResult =
  | { success: true; data: { sessionId: string } }
  | { success: false; error: string };

export type ReviewCardResult =
  | {
      success: true;
      data: {
        cardId: string;
        status: CardStatus;
        dueDate: string;
        correct: boolean;
      };
    }
  | { success: false; error: string };

export type EndStudySessionResult =
  | { success: true }
  | { success: false; error: string };

/**
 * Open a study session for one of the current user's decks. RLS independently
 * enforces deck ownership on insert (the policy's WITH CHECK matches
 * `user_id = auth.uid()`), so a foreign deckId inserts nothing.
 */
export async function startStudySession(
  input: StartStudySessionInput,
): Promise<StartStudySessionResult> {
  const parsed = startStudySessionSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Invalid input." };
  }

  try {
    const supabase = await createClient();

    const { data: claimsData } = await supabase.auth.getClaims();
    const claims = claimsData?.claims;
    if (!claims?.sub) {
      return { success: false, error: "You must be signed in to study." };
    }

    const { data: session, error } = await supabase
      .from("study_session")
      .insert({
        user_id: claims.sub,
        deck_id: parsed.data.deckId,
        mode: parsed.data.mode,
      })
      .select("id")
      .single();

    if (error || !session) {
      console.error("startStudySession: failed to insert session", error);
      return { success: false, error: "Could not start the session. Please try again." };
    }

    return { success: true, data: { sessionId: session.id as string } };
  } catch (error) {
    console.error("startStudySession: unexpected error", error);
    return { success: false, error: "Something went wrong. Please try again." };
  }
}

/**
 * Apply one review to a card: load its SR state (RLS-scoped to the caller's
 * decks), run the pure SM-2 scheduler, write the new SR columns, and bump the
 * session counters (+correct_count when the rating passed, q >= 3). No
 * revalidation mid-session — the client holds the queue; deck progress is
 * refreshed on endStudySession.
 */
export async function reviewCard(
  input: { cardId: string; rating: string; sessionId: string },
): Promise<ReviewCardResult> {
  const parsed = reviewCardSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Invalid input." };
  }

  try {
    const supabase = await createClient();

    const { data: claimsData } = await supabase.auth.getClaims();
    const claims = claimsData?.claims;
    if (!claims?.sub) {
      return { success: false, error: "You must be signed in to study." };
    }

    // Load the card's SR state. RLS scopes this to cards in the caller's decks,
    // so a foreign or missing id yields no row.
    const { data: card, error: loadError } = await supabase
      .from("card")
      .select("ease_factor, interval_days, repetitions")
      .eq("id", parsed.data.cardId)
      .maybeSingle<SrState>();

    if (loadError) {
      console.error("reviewCard: failed to load card SR state", loadError);
      return { success: false, error: "Could not load the card. Please try again." };
    }
    if (!card) {
      return { success: false, error: "Card not found." };
    }

    const next = schedule(card, parsed.data.rating, new Date());

    const { error: updateError } = await supabase
      .from("card")
      .update({
        ease_factor: next.ease_factor,
        interval_days: next.interval_days,
        repetitions: next.repetitions,
        due_date: next.due_date,
        last_reviewed_at: next.last_reviewed_at,
        status: next.status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", parsed.data.cardId);

    if (updateError) {
      console.error("reviewCard: failed to update card SR state", updateError);
      return { success: false, error: "Could not save your review. Please try again." };
    }

    const correct = RATINGS[parsed.data.rating] >= 3;

    // Bump the session counters. Read-then-write: Postgres has no chainable
    // atomic increment via the JS client, and a session is single-user, so a
    // read-modify-write is safe here. RLS scopes both the read and the write to
    // the owner's own session.
    const { data: session } = await supabase
      .from("study_session")
      .select("cards_reviewed, correct_count")
      .eq("id", parsed.data.sessionId)
      .maybeSingle<{ cards_reviewed: number; correct_count: number }>();

    if (session) {
      await supabase
        .from("study_session")
        .update({
          cards_reviewed: session.cards_reviewed + 1,
          correct_count: session.correct_count + (correct ? 1 : 0),
        })
        .eq("id", parsed.data.sessionId);
    }

    return {
      success: true,
      data: {
        cardId: parsed.data.cardId,
        status: next.status,
        dueDate: next.due_date,
        correct,
      },
    };
  } catch (error) {
    console.error("reviewCard: unexpected error", error);
    return { success: false, error: "Something went wrong. Please try again." };
  }
}

/**
 * Close a study session (stamp ended_at) and revalidate the deck detail page +
 * the vocabulary grid so their progress badges reflect the reviews just made.
 * RLS scopes the update to the caller's own session; the deck id is read back so
 * we know which deck page to revalidate.
 */
export async function endStudySession(
  input: { sessionId: string },
): Promise<EndStudySessionResult> {
  const parsed = endStudySessionSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Invalid input." };
  }

  try {
    const supabase = await createClient();

    const { data: claimsData } = await supabase.auth.getClaims();
    const claims = claimsData?.claims;
    if (!claims?.sub) {
      return { success: false, error: "You must be signed in to study." };
    }

    const { data: session, error } = await supabase
      .from("study_session")
      .update({ ended_at: new Date().toISOString() })
      .eq("id", parsed.data.sessionId)
      .select("deck_id")
      .maybeSingle<{ deck_id: string }>();

    if (error) {
      console.error("endStudySession: failed to end session", error);
      return { success: false, error: "Could not end the session. Please try again." };
    }

    if (session?.deck_id) {
      revalidatePath(`/vocabulary/decks/${session.deck_id}`);
      revalidatePath("/vocabulary");
    }

    return { success: true };
  } catch (error) {
    console.error("endStudySession: unexpected error", error);
    return { success: false, error: "Something went wrong. Please try again." };
  }
}
