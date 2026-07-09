"use client";

import { PartyPopper, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import {
  endStudySession,
  reviewCard,
  startStudySession,
} from "@/actions/study";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { QueueCard, Rating } from "@/types/study";

// The four self-rating buttons, in escalating order. Variants keep "again"
// (a lapse) visually distinct from the passing ratings.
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

interface StudySessionProps {
  deckId: string;
  deckName: string;
  cards: QueueCard[];
  backHref: string;
}

// One example sentence + its translation, shown on the card back. Renders
// nothing if the sentence is absent.
function ExampleRow({
  sentence,
  translation,
}: {
  sentence: string | null;
  translation: string | null;
}) {
  if (!sentence) return null;
  return (
    <li className="space-y-0.5">
      <p className="text-sm">{sentence}</p>
      {translation ? (
        <p className="text-sm text-muted-foreground">{translation}</p>
      ) : null}
    </li>
  );
}

export function StudySession({
  deckId,
  deckName,
  cards,
  backHref,
}: StudySessionProps) {
  const router = useRouter();

  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [reviewed, setReviewed] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [again, setAgain] = useState(0);
  const [finished, setFinished] = useState(false);

  // The active session id, set once startStudySession resolves. Kept in a ref
  // so the effect that opens the session runs exactly once.
  const sessionIdRef = useRef<string | null>(null);

  const total = cards.length;
  const card = cards[index];
  const done = finished || index >= total;

  // Open a study session on mount (flashcard mode). Runs once.
  useEffect(() => {
    let active = true;
    startStudySession({ deckId, mode: "flashcard" }).then((result) => {
      if (active && result.success) {
        sessionIdRef.current = result.data.sessionId;
      } else if (active && !result.success) {
        toast.error(result.error);
      }
    });
    return () => {
      active = false;
    };
  }, [deckId]);

  async function handleRate(rating: Rating) {
    if (submitting || !card) return;
    setSubmitting(true);

    const sessionId = sessionIdRef.current;
    if (sessionId) {
      const result = await reviewCard({ cardId: card.id, rating, sessionId });
      if (!result.success) {
        toast.error(result.error);
        setSubmitting(false);
        return;
      }
    }

    // Tally locally for the summary (the server tracks the authoritative count).
    setReviewed((n) => n + 1);
    if (rating === "again") setAgain((n) => n + 1);
    else setCorrect((n) => n + 1);

    const nextIndex = index + 1;
    if (nextIndex >= total) {
      await finish();
    } else {
      setIndex(nextIndex);
      setFlipped(false);
    }
    setSubmitting(false);
  }

  // Close the session (stamp ended_at + revalidate deck views) and show the
  // summary. Safe to call with no session id (nothing to end).
  async function finish() {
    const sessionId = sessionIdRef.current;
    if (sessionId) {
      await endStudySession({ sessionId });
    }
    setFinished(true);
  }

  async function handleExit() {
    await finish();
    router.push(backHref);
  }

  function handleStudyAgain() {
    // Re-pull the queue: the server component re-fetches due cards.
    router.refresh();
    router.push(`/vocabulary/decks/${deckId}/study`);
  }

  if (done) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col gap-6">
        <Card className="flex flex-col items-center gap-4 p-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            <PartyPopper className="h-6 w-6 text-muted-foreground" />
          </div>
          <div className="grid gap-1">
            <CardTitle>Session complete</CardTitle>
            <CardDescription>
              You reviewed {reviewed} {reviewed === 1 ? "card" : "cards"} in{" "}
              {deckName}.
            </CardDescription>
          </div>
          <div className="flex gap-6 text-sm">
            <div className="text-center">
              <p className="text-2xl font-semibold">{correct}</p>
              <p className="text-muted-foreground">Correct</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-semibold">{again}</p>
              <p className="text-muted-foreground">Again</p>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={handleStudyAgain}>Study again</Button>
            <Button variant="outline" asChild>
              <Link href={backHref}>Back to deck</Link>
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      {/* Header: progress + exit */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex-1">
          <div className="mb-1 flex items-center justify-between text-sm text-muted-foreground">
            <span>{deckName}</span>
            <span>
              {index + 1} / {total}
            </span>
          </div>
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuenow={index + 1}
            aria-valuemin={0}
            aria-valuemax={total}
          >
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${((index + 1) / total) * 100}%` }}
            />
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={handleExit}
          aria-label="Exit session"
        >
          <X className="h-5 w-5" />
        </Button>
      </div>

      {/* Flip card */}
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

            {(card.synonym_1 || card.synonym_2) && (
              <div>
                <p className="text-xs font-medium uppercase text-muted-foreground">
                  Synonyms
                </p>
                <p className="text-sm">
                  {[card.synonym_1, card.synonym_2].filter(Boolean).join(", ")}
                </p>
              </div>
            )}

            {(card.example_1 || card.example_2 || card.example_3) && (
              <div>
                <p className="text-xs font-medium uppercase text-muted-foreground">
                  Examples
                </p>
                <ul className="mt-1 space-y-2">
                  <ExampleRow
                    sentence={card.example_1}
                    translation={card.example_1_translation}
                  />
                  <ExampleRow
                    sentence={card.example_2}
                    translation={card.example_2_translation}
                  />
                  <ExampleRow
                    sentence={card.example_3}
                    translation={card.example_3_translation}
                  />
                </ul>
              </div>
            )}
          </Card>
        </button>
      </div>

      {/* Rating buttons — only once flipped */}
      {flipped ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {RATING_BUTTONS.map(({ rating, label, variant }) => (
            <Button
              key={rating}
              variant={variant}
              size="lg"
              className="h-14 text-base"
              disabled={submitting}
              onClick={() => handleRate(rating)}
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
