import { Library } from "lucide-react";
import type { Metadata } from "next";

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
import type { Deck } from "@/types/deck";
import type { Language } from "@/types/language";

export const metadata: Metadata = {
  title: "Vocabulary",
};

export default async function VocabularyPage() {
  const supabase = await createClient();
  const [decksResult, languagesResult] = await Promise.all([
    supabase.from("deck").select("*").order("created_at", { ascending: false }),
    supabase.from("language").select("code, name").order("name"),
  ]);

  const decks = (decksResult.data ?? []) as Deck[];
  const languages = (languagesResult.data ?? []) as Language[];
  // Decks store the ISO code; resolve to the display name (fall back to the raw
  // code if a language ever went missing from the reference table).
  const languageName = new Map(languages.map((l) => [l.code, l.name]));
  const displayLanguage = (code: string) => languageName.get(code) ?? code;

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
          {decks.map((deck) => (
            <Card key={deck.id} className="flex flex-col">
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
                    <DeckCardMenu deck={deck} languages={languages} />
                  </div>
                </div>
                {deck.description ? (
                  <CardDescription>{deck.description}</CardDescription>
                ) : null}
              </CardHeader>
              <CardContent className="mt-auto">
                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary">0 new</Badge>
                  <Badge variant="secondary">0 learning</Badge>
                  <Badge variant="secondary">0 mastered</Badge>
                </div>
              </CardContent>
              <CardFooter className="text-xs text-muted-foreground">
                0 cards total
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
