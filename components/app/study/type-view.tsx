"use client";

import { Check, X } from "lucide-react";
import { useState } from "react";

import { CardBack } from "@/components/app/study/card-back";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { isCorrect } from "@/lib/study/answer-match";
import { TEXT_MAX } from "@/lib/schemas/card";
import { cn } from "@/lib/utils";
import type { QueueCard, Rating } from "@/types/study";

/**
 * Type mode: show the word, type the translation, submit (Enter or button). On
 * submit the answer is auto-checked (`isCorrect` against translation + both
 * synonyms); the derived rating (correct → good, incorrect → again) is sent via
 * the shell's `onGrade` on **Continue**, so scheduling reuses `reviewCard`
 * unchanged. `key`-ed by card in the shell, so local state resets per card.
 */
export function TypeView({
  card,
  submitting,
  onGrade,
}: {
  card: QueueCard;
  submitting: boolean;
  onGrade: (rating: Rating) => void;
}) {
  const [value, setValue] = useState("");
  const [checked, setChecked] = useState<boolean | null>(null);

  const graded = checked !== null;

  function handleSubmit() {
    if (graded) return;
    const correct = isCorrect(value, {
      translation: card.translation,
      synonym1: card.synonym_1,
      synonym2: card.synonym_2,
    });
    setChecked(correct);
  }

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex min-h-[16rem] flex-col gap-6 p-8">
        <div className="text-center">
          <p className="text-xs font-medium uppercase text-muted-foreground">
            Translate
          </p>
          <p className="mt-1 text-3xl font-semibold">{card.word}</p>
        </div>

        {graded ? (
          <div className="flex flex-col gap-4">
            <div
              className={cn(
                "flex items-center gap-2 rounded-md border p-3 text-sm",
                checked
                  ? "border-emerald-500/40 text-emerald-600 dark:text-emerald-400"
                  : "border-destructive/40 text-destructive",
              )}
            >
              {checked ? (
                <Check className="h-4 w-4 shrink-0" />
              ) : (
                <X className="h-4 w-4 shrink-0" />
              )}
              <span>
                {checked ? "Correct" : "Incorrect"} — you typed
                {value.trim() ? ` “${value.trim()}”` : " nothing"}.
              </span>
            </div>
            <CardBack card={card} showTranslation />
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmit();
            }}
            className="flex flex-col gap-3"
          >
            <Input
              autoFocus
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Type the translation"
              aria-label="Your answer"
              maxLength={TEXT_MAX}
              className="h-12 text-base"
            />
          </form>
        )}
      </Card>

      {graded ? (
        <Button
          size="lg"
          className="h-14 text-base"
          disabled={submitting}
          onClick={() => onGrade(checked ? "good" : "again")}
        >
          Continue
        </Button>
      ) : (
        <Button
          size="lg"
          className="h-14 text-base"
          onClick={handleSubmit}
        >
          Check
        </Button>
      )}
    </div>
  );
}
