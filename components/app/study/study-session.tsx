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
import { FlashcardView } from "@/components/app/study/flashcard-view";
import { MultipleChoiceView } from "@/components/app/study/multiple-choice-view";
import { TypeView } from "@/components/app/study/type-view";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import type { QueueCard, Rating, StudyMode } from "@/types/study";

interface StudySessionProps {
  deckId: string;
  deckName: string;
  // English display names of the deck's languages, shown as flashcard labels.
  // `target` is the word's language (front), `source` the translation's (back).
  sourceLanguageName: string;
  targetLanguageName: string;
  mode: StudyMode;
  cards: QueueCard[];
  // The deck's translation pool, used to build MC distractors. Empty for the
  // non-MC modes (the page only fetches it when needed).
  deckTranslations: string[];
  backHref: string;
  // A one-off notice to surface on mount (e.g. "MC unavailable — using
  // flashcard" after the small-deck redirect).
  notice?: "mc-unavailable";
}

/**
 * The study session shell: owns the session lifecycle (start/review/end),
 * progress, exit, and summary, and renders the active mode's view. Each view
 * calls `handleGrade(rating)` — the flashcard view passes a self-rating, the
 * auto-graded views pass a derived one (correct → good, incorrect → again). All
 * three share the same `reviewCard` scheduling path.
 */
export function StudySession({
  deckId,
  deckName,
  sourceLanguageName,
  targetLanguageName,
  mode,
  cards,
  deckTranslations,
  backHref,
  notice,
}: StudySessionProps) {
  const router = useRouter();

  const [index, setIndex] = useState(0);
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

  // Open a study session on mount, tagged with the chosen mode. Runs once.
  useEffect(() => {
    let active = true;
    startStudySession({ deckId, mode }).then((result) => {
      if (active && result.success) {
        sessionIdRef.current = result.data.sessionId;
      } else if (active && !result.success) {
        toast.error(result.error);
      }
    });
    return () => {
      active = false;
    };
  }, [deckId, mode]);

  // Show the fell-back-to-flashcard notice once on mount.
  useEffect(() => {
    if (notice === "mc-unavailable") {
      toast.info("Multiple choice needs at least 4 cards — using flashcard.");
    }
  }, [notice]);

  async function handleGrade(rating: Rating) {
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
    // A pass is anything but "again" — matching reviewCard's q >= 3 rule.
    setReviewed((n) => n + 1);
    if (rating === "again") setAgain((n) => n + 1);
    else setCorrect((n) => n + 1);

    const nextIndex = index + 1;
    if (nextIndex >= total) {
      await finish();
    } else {
      setIndex(nextIndex);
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
    // Re-pull the queue in the same mode: the server component re-fetches due
    // cards.
    router.refresh();
    router.push(`/vocabulary/decks/${deckId}/study?mode=${mode}`);
  }

  if (done) {
    const accuracy = reviewed > 0 ? Math.round((correct / reviewed) * 100) : 0;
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
            <div className="text-center">
              <p className="text-2xl font-semibold tabular-nums">{accuracy}%</p>
              <p className="text-muted-foreground">Accuracy</p>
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
            <span>
              {deckName} · Card {index + 1} / {total}
            </span>
            {mode === "flashcard" ? <span>Space to flip</span> : null}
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

      {/* Active mode view. Keyed by card id so each view resets its local state
          (flip / typed answer / picked option) on advance. */}
      {mode === "type" ? (
        <TypeView
          key={card.id}
          card={card}
          submitting={submitting}
          onGrade={handleGrade}
        />
      ) : mode === "multiple_choice" ? (
        <MultipleChoiceView
          key={card.id}
          card={card}
          deckTranslations={deckTranslations}
          submitting={submitting}
          onGrade={handleGrade}
        />
      ) : (
        <FlashcardView
          key={card.id}
          card={card}
          sourceLanguageName={sourceLanguageName}
          targetLanguageName={targetLanguageName}
          submitting={submitting}
          onGrade={handleGrade}
        />
      )}
    </div>
  );
}
