"use client";

import { useEffect, useState } from "react";
import { RotateCw } from "lucide-react";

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

// A small uppercase caption for the language of the face's content.
function LanguageLabel({ name }: { name: string }) {
  return (
    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
      {name}
    </p>
  );
}

/**
 * Flashcard mode: show the word, flip to reveal the answer, then self-rate. The
 * rating is passed straight through to the shell's `onGrade` (no derivation).
 * `key`-ed by card in the shell, so local flip state resets per card. Space
 * flips the card (this view only mounts in flashcard mode).
 *
 * Only the active face is rendered (in normal flow), so the card grows to fit
 * each card's content — no fixed height, so no clipping and no scrollbar. The
 * flip is a short rotate-Y + fade on the single visible face rather than a true
 * two-face 3D rotate (which would require a fixed height).
 */
export function FlashcardView({
  card,
  sourceLanguageName,
  targetLanguageName,
  submitting,
  onGrade,
}: {
  card: QueueCard;
  // English names of the deck's languages: target = the word (front), source =
  // the translation (back).
  sourceLanguageName: string;
  targetLanguageName: string;
  submitting: boolean;
  onGrade: (rating: Rating) => void;
}) {
  const [flipped, setFlipped] = useState(false);
  // Drives the brief flip animation when the face changes.
  const [animating, setAnimating] = useState(false);

  const flip = () => {
    setFlipped((f) => !f);
    setAnimating(true);
  };

  // Space flips the card. Ignore it when the focus is in a typing context or on
  // a button (so Space still activates a focused rating button normally).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "Space" && event.key !== " ") return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "BUTTON" ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      flip();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <button
        type="button"
        onClick={flip}
        aria-label={flipped ? "Show word" : "Reveal answer"}
        className="block w-full cursor-pointer text-left"
      >
        <Card
          onTransitionEnd={() => setAnimating(false)}
          className={cn(
            "min-h-72 p-8 transition-all duration-300",
            // A brief horizontal squish + fade reads as a card turning, without
            // a fixed-height two-face 3D card (which would clip long content or
            // waste space on short cards).
            animating && "scale-x-95 opacity-70",
          )}
        >
          {flipped ? (
            // Back: translation, synonyms, examples.
            <div className="flex flex-col gap-4">
              <div className="space-y-1">
                <LanguageLabel name={sourceLanguageName} />
                <p className="text-3xl font-semibold tracking-tight">
                  {card.translation}
                </p>
              </div>
              <CardBack card={card} />
            </div>
          ) : (
            // Front: the word.
            <div className="flex min-h-56 flex-col items-center justify-center gap-3 text-center">
              <LanguageLabel name={targetLanguageName} />
              <p className="text-4xl font-semibold tracking-tight">
                {card.word}
              </p>
              <p className="text-sm text-muted-foreground">Tap to flip</p>
              <RotateCw className="mt-1 h-4 w-4 text-muted-foreground" />
            </div>
          )}
        </Card>
      </button>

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
        <Button size="lg" className="h-14 text-base" onClick={flip}>
          Reveal answer
        </Button>
      )}
    </div>
  );
}
