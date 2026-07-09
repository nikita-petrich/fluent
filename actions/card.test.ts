import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createCard } from "@/actions/card";
import { createClient } from "@/lib/supabase/server";
import {
  createMockSupabase,
  type MockConfig,
} from "@/tests/helpers/supabase-mock";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

const DECK_ID = "11111111-1111-4111-8111-111111111111";

function useSupabase(config: MockConfig) {
  vi.mocked(createClient).mockResolvedValue(createMockSupabase(config).client);
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("createCard", () => {
  it("rejects invalid input before touching the database", async () => {
    useSupabase({});

    const result = await createCard({
      deckId: "not-a-uuid",
      word: "",
      translation: "hello",
    });

    expect(result.success).toBe(false);
    expect(createClient).not.toHaveBeenCalled();
  });

  it("rejects an unauthenticated request", async () => {
    useSupabase({ claims: null });

    const result = await createCard({
      deckId: DECK_ID,
      word: "hola",
      translation: "hello",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toMatch(/signed in/i);
    }
  });

  it("creates a card (no tags) and revalidates", async () => {
    useSupabase({
      tables: {
        card: [{ data: { id: "c1", word: "hola" }, error: null }], // insert
        card_tag: [{ data: [], error: null }], // syncCardTags: current links
      },
    });

    const result = await createCard({
      deckId: DECK_ID,
      word: "hola",
      translation: "hello",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.id).toBe("c1");
    }
    expect(revalidatePath).toHaveBeenCalledWith(`/vocabulary/decks/${DECK_ID}`);
    expect(revalidatePath).toHaveBeenCalledWith("/vocabulary");
  });

  it("surfaces a duplicate word as an inline field error", async () => {
    useSupabase({
      tables: {
        card: [{ data: null, error: { code: "23505" } }], // unique violation
      },
    });

    const result = await createCard({
      deckId: DECK_ID,
      word: "hola",
      translation: "hello",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.field).toBe("word");
      expect(result.error).toMatch(/already exists/i);
    }
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
