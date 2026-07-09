"use client";

import { Check, X } from "lucide-react";
import { useState } from "react";

import { CardBack } from "@/components/app/study/card-back";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { buildChoices } from "@/lib/study/choices";
import { normalizeAnswer } from "@/lib/study/answer-match";
import { cn } from "@/lib/utils";
import type { QueueCard, Rating } from "@/types/study";

// Fisher–Yates shuffle. Lives in the view (not the pure module, which must stay
// deterministic for tests) — this is where real randomness belongs.
function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Multiple-choice mode: show the word and 4 option buttons (1 correct + 3
 * distractors from the deck, shuffled). On pick, options lock and correct /
 * incorrect is highlighted; the derived rating (correct → good, incorrect →
 * again) is sent via the shell's `onGrade` on **Continue**, reusing `reviewCard`
 * unchanged. `key`-ed by card in the shell, so options + state reset per card.
 */
export function MultipleChoiceView({
  card,
  deckTranslations,
  submitting,
  onGrade,
}: {
  card: QueueCard;
  deckTranslations: string[];
  submitting: boolean;
  onGrade: (rating: Rating) => void;
}) {
  // Build the options once per mount (the shell remounts this per card via key).
  const [options] = useState(() =>
    buildChoices(
      {
        translation: card.translation,
        synonym1: card.synonym_1,
        synonym2: card.synonym_2,
      },
      deckTranslations,
      shuffle,
    ),
  );
  const [picked, setPicked] = useState<string | null>(null);

  const answerKey = normalizeAnswer(card.translation);
  const graded = picked !== null;
  const pickedCorrect = graded && normalizeAnswer(picked) === answerKey;

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex min-h-[10rem] flex-col items-center justify-center gap-1 p-8 text-center">
        <p className="text-xs font-medium uppercase text-muted-foreground">
          Translate
        </p>
        <p className="text-3xl font-semibold">{card.word}</p>
      </Card>

      <div className="grid gap-3">
        {options.map((option) => {
          const isAnswer = normalizeAnswer(option) === answerKey;
          const isPicked = picked === option;
          // After grading: the correct option is emphasized; a wrong pick is
          // marked destructive. Before grading: neutral outline buttons.
          const state = !graded
            ? "idle"
            : isAnswer
              ? "correct"
              : isPicked
                ? "wrong"
                : "muted";
          return (
            <Button
              key={option}
              variant="outline"
              size="lg"
              disabled={graded || submitting}
              onClick={() => setPicked(option)}
              className={cn(
                "h-auto min-h-14 justify-start whitespace-normal py-3 text-left text-base",
                state === "correct" &&
                  "border-emerald-500/60 text-emerald-600 disabled:opacity-100 dark:text-emerald-400",
                state === "wrong" &&
                  "border-destructive/60 text-destructive disabled:opacity-100",
                state === "muted" && "opacity-60",
              )}
            >
              {(state === "correct" || state === "wrong") && (
                <span className="mr-2">
                  {state === "correct" ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <X className="h-4 w-4" />
                  )}
                </span>
              )}
              {option}
            </Button>
          );
        })}
      </div>

      {graded ? (
        <div className="flex flex-col gap-4">
          <CardBack card={card} showTranslation />
          <Button
            size="lg"
            className="h-14 text-base"
            disabled={submitting}
            onClick={() => onGrade(pickedCorrect ? "good" : "again")}
          >
            Continue
          </Button>
        </div>
      ) : null}
    </div>
  );
}
