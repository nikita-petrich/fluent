import { PartyPopper } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { StudySession } from "@/components/app/study/study-session";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { canUseMultipleChoice } from "@/lib/study/choices";
import { parseStudyMode } from "@/lib/study/mode";
import { orderQueue } from "@/lib/study/queue";
import { createClient } from "@/lib/supabase/server";
import type { Deck } from "@/types/deck";
import type { Language } from "@/types/language";
import type { QueueCard } from "@/types/study";

// Guard the dynamic segment before it reaches the DB — a non-UUID would raise a
// Postgres type error instead of a clean 404.
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The card columns the study session needs: content (shown on the flashcard)
// plus the SR fields the scheduler reads.
const QUEUE_COLUMNS =
  "id, word, translation, synonym_1, synonym_2, example_1, example_1_translation, example_2, example_2_translation, example_3, example_3_translation, ease_factor, interval_days, repetitions, due_date, last_reviewed_at";

interface StudyPageProps {
  params: Promise<{ deckId: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export async function generateMetadata({
  params,
}: StudyPageProps): Promise<Metadata> {
  const { deckId } = await params;
  if (!UUID_RE.test(deckId)) {
    return { title: "Study" };
  }

  const supabase = await createClient();
  const { data: deck } = await supabase
    .from("deck")
    .select("name")
    .eq("id", deckId)
    .maybeSingle<Pick<Deck, "name">>();

  return { title: deck ? `Study · ${deck.name}` : "Study" };
}

export default async function StudyPage({
  params,
  searchParams,
}: StudyPageProps) {
  const { deckId } = await params;
  if (!UUID_RE.test(deckId)) {
    notFound();
  }

  const mode = parseStudyMode((await searchParams).mode);

  const supabase = await createClient();

  // RLS scopes this to decks the user owns, so a foreign or missing id yields no
  // row → 404.
  const { data: deck } = await supabase
    .from("deck")
    .select("id, name, source_language, target_language")
    .eq("id", deckId)
    .maybeSingle<
      Pick<Deck, "id" | "name" | "source_language" | "target_language">
    >();

  if (!deck) {
    notFound();
  }

  // Resolve the deck's language codes to their English display names (e.g.
  // "de" → "German") for the flashcard labels. Falls back to the raw code.
  const { data: languageRows } = await supabase
    .from("language")
    .select("code, name");
  const languageName = new Map(
    ((languageRows ?? []) as Language[]).map((l) => [l.code, l.name]),
  );
  const displayLanguage = (code: string) => languageName.get(code) ?? code;
  const sourceLanguageName = displayLanguage(deck.source_language);
  const targetLanguageName = displayLanguage(deck.target_language);

  const backHref = `/vocabulary/decks/${deck.id}`;
  const nowIso = new Date().toISOString();

  // Multiple choice needs a translation pool for distractors and at least 4
  // cards in the deck. Fetch the deck's translations only for that mode; if the
  // deck is too small, fall back to flashcard rather than render a broken quiz.
  let deckTranslations: string[] = [];
  if (mode === "multiple_choice") {
    const { data: translationRows } = await supabase
      .from("card")
      .select("translation")
      .eq("deck_id", deck.id);

    deckTranslations = ((translationRows ?? []) as { translation: string }[]).map(
      (row) => row.translation,
    );

    if (!canUseMultipleChoice(deckTranslations.length)) {
      redirect(`${backHref}/study?mode=flashcard&notice=mc-unavailable`);
    }
  }

  // The due queue: cards whose due_date has passed. RLS keeps this to the
  // caller's own cards. Over-fetch a little past the session cap so orderQueue
  // can apply the new-first ordering before slicing.
  const { data: dueRows } = await supabase
    .from("card")
    .select(QUEUE_COLUMNS)
    .eq("deck_id", deck.id)
    .lte("due_date", nowIso)
    .order("due_date", { ascending: true })
    .limit(200);

  const queue = orderQueue((dueRows ?? []) as QueueCard[], new Date());

  if (queue.length === 0) {
    // Nothing due. If the deck has cards but none are due yet, surface the
    // soonest due date so the learner knows when to come back.
    const { data: soonest } = await supabase
      .from("card")
      .select("due_date")
      .eq("deck_id", deck.id)
      .order("due_date", { ascending: true })
      .limit(1)
      .maybeSingle<{ due_date: string }>();

    return (
      <div className="mx-auto flex w-full max-w-md flex-col gap-6">
        <Card className="flex flex-col items-center gap-4 p-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            <PartyPopper className="h-6 w-6 text-muted-foreground" />
          </div>
          <div className="grid gap-1">
            <CardTitle>All caught up 🎉</CardTitle>
            <CardDescription className="max-w-sm">
              {soonest
                ? `Nothing due in ${deck.name} right now. Next card is due ${formatDue(
                    soonest.due_date,
                  )}.`
                : `Nothing due in ${deck.name} right now.`}
            </CardDescription>
          </div>
          <Button asChild>
            <Link href={backHref}>Back to deck</Link>
          </Button>
        </Card>
      </div>
    );
  }

  // Surface the "MC unavailable, fell back to flashcard" toast once, when the
  // small-deck redirect above landed us here.
  const notice =
    (await searchParams).notice === "mc-unavailable"
      ? "mc-unavailable"
      : undefined;

  return (
    <StudySession
      deckId={deck.id}
      deckName={deck.name}
      sourceLanguageName={sourceLanguageName}
      targetLanguageName={targetLanguageName}
      mode={mode}
      cards={queue}
      deckTranslations={deckTranslations}
      backHref={backHref}
      notice={notice}
    />
  );
}

// A short, human-friendly relative-ish due label ("today", "tomorrow", or a
// date). Computed against the app timezone (UTC) day boundary.
function formatDue(dueIso: string): string {
  const due = new Date(dueIso);
  const startOfDay = (d: Date) =>
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const days = Math.round(
    (startOfDay(due) - startOfDay(new Date())) / 86_400_000,
  );
  if (days <= 0) return "today";
  if (days === 1) return "tomorrow";
  return due.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}
