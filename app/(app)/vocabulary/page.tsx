import { Library } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { DeckCardMenu } from "@/components/app/deck-card-menu";
import { NewDeckButton } from "@/components/app/new-deck-button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import type { CardStatus } from "@/types/card";
import type { Deck } from "@/types/deck";
import type { Language } from "@/types/language";

export const metadata: Metadata = {
  title: "Vocabulary",
};

interface DeckProgress {
  new: number;
  learning: number;
  mastered: number;
  total: number;
}

const EMPTY_PROGRESS: DeckProgress = { new: 0, learning: 0, mastered: 0, total: 0 };

export default async function VocabularyPage() {
  const supabase = await createClient();
  const [decksResult, languagesResult, cardsResult] = await Promise.all([
    supabase.from("deck").select("*").order("created_at", { ascending: false }),
    supabase.from("language").select("code, name").order("name"),
    // One aggregated read of every card the user owns (RLS scopes it to their
    // decks) — grouped in memory below, so deck progress needs no per-deck query.
    supabase.from("card").select("deck_id, status"),
  ]);

  const decks = (decksResult.data ?? []) as Deck[];
  const languages = (languagesResult.data ?? []) as Language[];
  // Decks store the ISO code; resolve to the display name (fall back to the raw
  // code if a language ever went missing from the reference table).
  const languageName = new Map(languages.map((l) => [l.code, l.name]));
  const displayLanguage = (code: string) => languageName.get(code) ?? code;

  const cardRows = (cardsResult.data ?? []) as {
    deck_id: string;
    status: CardStatus;
  }[];
  const progressByDeck = new Map<string, DeckProgress>();
  for (const { deck_id, status } of cardRows) {
    const progress = progressByDeck.get(deck_id) ?? { ...EMPTY_PROGRESS };
    progress[status] += 1;
    progress.total += 1;
    progressByDeck.set(deck_id, progress);
  }

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Vocabulary</h1>
          <p className="text-muted-foreground">Your decks</p>
        </div>
        {decks.length > 0 ? <NewDeckButton languages={languages} /> : null}
      </div>

      {decks.length === 0 ? (
        <Card className="flex flex-col items-center gap-4 p-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            <Library className="h-6 w-6 text-muted-foreground" />
          </div>
          <div className="grid gap-1">
            <CardTitle>No decks yet</CardTitle>
            <CardDescription className="max-w-sm">
              Create your first deck to start collecting words and studying them
              with spaced repetition.
            </CardDescription>
          </div>
          <NewDeckButton languages={languages} label="Create your first deck" />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {decks.map((deck) => {
            const progress = progressByDeck.get(deck.id) ?? EMPTY_PROGRESS;
            return (
              <Card
                key={deck.id}
                className="relative flex flex-col transition-colors hover:bg-muted/50"
              >
                {/* Whole-card link to the deck detail page. The actions menu sits
                    above it (relative z-10) so its clicks don't navigate. */}
                <Link
                  href={`/vocabulary/decks/${deck.id}`}
                  className="absolute inset-0 rounded-xl"
                >
                  <span className="sr-only">Open {deck.name}</span>
                </Link>
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="min-w-0 wrap-break-word">
                      {deck.name}
                    </CardTitle>
                    <div className="flex shrink-0 items-center gap-1">
                      <Badge variant="outline">
                        {displayLanguage(deck.source_language)} →{" "}
                        {displayLanguage(deck.target_language)}
                      </Badge>
                      <div className="relative z-10">
                        <DeckCardMenu
                          deck={deck}
                          languages={languages}
                          cardCount={progress.total}
                        />
                      </div>
                    </div>
                  </div>
                  {deck.description ? (
                    <CardDescription>{deck.description}</CardDescription>
                  ) : null}
                </CardHeader>
                <CardContent className="mt-auto">
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="secondary">{progress.new} new</Badge>
                    <Badge variant="secondary">
                      {progress.learning} learning
                    </Badge>
                    <Badge variant="secondary">
                      {progress.mastered} mastered
                    </Badge>
                  </div>
                </CardContent>
                <CardFooter className="text-xs text-muted-foreground">
                  {progress.total} {progress.total === 1 ? "card" : "cards"} total
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
