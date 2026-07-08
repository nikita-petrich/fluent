import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { mockDecks } from "@/lib/mock-data";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Vocabulary",
};

export default function VocabularyPage() {
  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Vocabulary</h1>
        <p className="text-muted-foreground">Your decks</p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {mockDecks.map((deck) => {
          const total =
            deck.newCount + deck.learningCount + deck.masteredCount;
          return (
            <Card key={deck.id} className="flex flex-col">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <CardTitle>{deck.name}</CardTitle>
                  <Badge variant="outline" className="shrink-0">
                    {deck.sourceLanguage} → {deck.targetLanguage}
                  </Badge>
                </div>
                <CardDescription>{deck.description}</CardDescription>
              </CardHeader>
              <CardContent className="mt-auto">
                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary">{deck.newCount} new</Badge>
                  <Badge variant="secondary">
                    {deck.learningCount} learning
                  </Badge>
                  <Badge variant="secondary">
                    {deck.masteredCount} mastered
                  </Badge>
                </div>
              </CardContent>
              <CardFooter className="text-xs text-muted-foreground">
                {total} cards total
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
