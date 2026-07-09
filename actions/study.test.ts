import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  endStudySession,
  reviewCard,
  startStudySession,
} from "@/actions/study";
import { createClient } from "@/lib/supabase/server";
import {
  createMockSupabase,
  type MockConfig,
} from "@/tests/helpers/supabase-mock";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

const DECK_ID = "11111111-1111-4111-8111-111111111111";
const CARD_ID = "22222222-2222-4222-8222-222222222222";
const SESSION_ID = "33333333-3333-4333-8333-333333333333";

function useSupabase(config: MockConfig) {
  vi.mocked(createClient).mockResolvedValue(createMockSupabase(config).client);
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("startStudySession", () => {
  it("rejects invalid input before touching the database", async () => {
    useSupabase({});
    const result = await startStudySession({ deckId: "nope", mode: "flashcard" });
    expect(result.success).toBe(false);
    expect(createClient).not.toHaveBeenCalled();
  });

  it("rejects an unauthenticated request", async () => {
    useSupabase({ claims: null });
    const result = await startStudySession({ deckId: DECK_ID, mode: "flashcard" });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error).toMatch(/signed in/i);
  });

  it("inserts a session and returns its id", async () => {
    useSupabase({
      tables: { study_session: [{ data: { id: SESSION_ID }, error: null }] },
    });
    const result = await startStudySession({ deckId: DECK_ID, mode: "flashcard" });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.sessionId).toBe(SESSION_ID);
  });
});

describe("reviewCard", () => {
  it("rejects an invalid rating before touching the database", async () => {
    useSupabase({});
    const result = await reviewCard({
      cardId: CARD_ID,
      rating: "sideways",
      sessionId: SESSION_ID,
    });
    expect(result.success).toBe(false);
    expect(createClient).not.toHaveBeenCalled();
  });

  it("rejects an unauthenticated request", async () => {
    useSupabase({ claims: null });
    const result = await reviewCard({
      cardId: CARD_ID,
      rating: "good",
      sessionId: SESSION_ID,
    });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error).toMatch(/signed in/i);
  });

  it("updates SR state and counts a passing rating as correct", async () => {
    useSupabase({
      tables: {
        // 1) load SR state, 2) update card (no meaningful return)
        card: [
          {
            data: { ease_factor: 2.5, interval_days: 0, repetitions: 0 },
            error: null,
          },
          { data: null, error: null },
        ],
        // 3) read session counters, 4) update counters
        study_session: [
          { data: { cards_reviewed: 0, correct_count: 0 }, error: null },
          { data: null, error: null },
        ],
      },
    });

    const result = await reviewCard({
      cardId: CARD_ID,
      rating: "good",
      sessionId: SESSION_ID,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.correct).toBe(true); // q(good)=4 >= 3
      expect(result.data.status).toBe("learning");
      // good on a new card → interval 1 day → due tomorrow (a future date)
      expect(new Date(result.data.dueDate).getTime()).toBeGreaterThan(Date.now());
    }
  });

  it("counts an 'again' rating as incorrect (lapse)", async () => {
    useSupabase({
      tables: {
        card: [
          {
            data: { ease_factor: 2.5, interval_days: 40, repetitions: 8 },
            error: null,
          },
          { data: null, error: null },
        ],
        study_session: [
          { data: { cards_reviewed: 3, correct_count: 2 }, error: null },
          { data: null, error: null },
        ],
      },
    });

    const result = await reviewCard({
      cardId: CARD_ID,
      rating: "again",
      sessionId: SESSION_ID,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.correct).toBe(false); // q(again)=1 < 3
      expect(result.data.status).toBe("learning");
    }
  });

  it("fails cleanly when the card is not found (RLS miss)", async () => {
    useSupabase({
      tables: { card: [{ data: null, error: null }] }, // SR load returns no row
    });
    const result = await reviewCard({
      cardId: CARD_ID,
      rating: "good",
      sessionId: SESSION_ID,
    });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error).toMatch(/not found/i);
  });
});

describe("endStudySession", () => {
  it("rejects an unauthenticated request", async () => {
    useSupabase({ claims: null });
    const result = await endStudySession({ sessionId: SESSION_ID });
    expect(result.success).toBe(false);
  });

  it("stamps ended_at and revalidates the deck views", async () => {
    useSupabase({
      tables: {
        study_session: [{ data: { deck_id: DECK_ID }, error: null }],
      },
    });

    const result = await endStudySession({ sessionId: SESSION_ID });

    expect(result.success).toBe(true);
    expect(revalidatePath).toHaveBeenCalledWith(`/vocabulary/decks/${DECK_ID}`);
    expect(revalidatePath).toHaveBeenCalledWith("/vocabulary");
  });
});
