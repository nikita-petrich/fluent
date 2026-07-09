"use client";

import { useState } from "react";

import { CardBack } from "@/components/app/study/card-back";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { QueueCard, Rating } from "@/types/study";

// The four self-rating buttons, in escalating order. Variants keep "again" (a
// lapse) visually distinct from the passing ratings.
const RATING_BUTTONS: {
  rating: Rating;
  label: string;
  variant: "destructive" | "outline" | "secondary" | "default";
}[] = [
  { rating: "again", label: "Again", variant: "destructive" },
  { rating: "hard", label: "Hard", variant: "outline" },
  { rating: "good", label: "Good", variant: "secondary" },
  { rating: "easy", label: "Easy", variant: "default" },
];

/**
 * Flashcard mode: show the word, flip to reveal the answer, then self-rate. The
 * rating is passed straight through to the shell's `onGrade` (no derivation).
 * `key`-ed by card in the shell, so local flip state resets per card.
 */
export function FlashcardView({
  card,
  submitting,
  onGrade,
}: {
  card: QueueCard;
  submitting: boolean;
  onGrade: (rating: Rating) => void;
}) {
  const [flipped, setFlipped] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <div className="perspective-1000">
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          className={cn(
            "relative w-full min-h-[20rem] cursor-pointer text-left transition-transform duration-500 transform-3d",
            flipped && "rotate-y-180",
          )}
          aria-label={flipped ? "Show word" : "Reveal answer"}
        >
          {/* Front: the word */}
          <Card className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-8 backface-hidden">
            <p className="text-3xl font-semibold">{card.word}</p>
            <p className="text-sm text-muted-foreground">Tap to reveal</p>
          </Card>

          {/* Back: translation, synonyms, examples */}
          <Card className="absolute inset-0 flex flex-col gap-4 overflow-y-auto p-8 backface-hidden rotate-y-180">
            <div>
              <p className="text-2xl font-semibold">{card.translation}</p>
              <p className="text-sm text-muted-foreground">{card.word}</p>
            </div>
            <CardBack card={card} />
          </Card>
        </button>
      </div>

      {flipped ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {RATING_BUTTONS.map(({ rating, label, variant }) => (
            <Button
              key={rating}
              variant={variant}
              size="lg"
              className="h-14 text-base"
              disabled={submitting}
              onClick={() => onGrade(rating)}
            >
              {label}
            </Button>
          ))}
        </div>
      ) : (
        <Button
          size="lg"
          className="h-14 text-base"
          onClick={() => setFlipped(true)}
        >
          Reveal answer
        </Button>
      )}
    </div>
  );
}
