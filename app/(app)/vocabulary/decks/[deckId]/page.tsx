import { Layers, Upload } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AddCardButton } from "@/components/app/add-card-button";
import { CardRowMenu } from "@/components/app/card-row-menu";
import { DeckCardMenu } from "@/components/app/deck-card-menu";
import { SetBreadcrumbLabel } from "@/components/app/set-breadcrumb-label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { createClient } from "@/lib/supabase/server";
import type { Card as CardType, CardStatus, CardWithTags } from "@/types/card";
import type { Deck } from "@/types/deck";
import type { Language } from "@/types/language";
import type { Tag } from "@/types/tag";

// Guard the dynamic segment before it reaches the DB — a non-UUID would raise a
// Postgres type error instead of a clean 404.
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Raw shape of the cards query: a card row plus its nested tag links.
type CardQueryRow = CardType & {
  card_tag: { tag: Pick<Tag, "id" | "name"> | null }[] | null;
};

interface DeckDetailPageProps {
  params: Promise<{ deckId: string }>;
}

export async function generateMetadata({
  params,
}: DeckDetailPageProps): Promise<Metadata> {
  const { deckId } = await params;
  if (!UUID_RE.test(deckId)) {
    return { title: "Deck" };
  }

  const supabase = await createClient();
  const { data: deck } = await supabase
    .from("deck")
    .select("name")
    .eq("id", deckId)
    .maybeSingle<Pick<Deck, "name">>();

  return { title: deck?.name ?? "Deck" };
}

export default async function DeckDetailPage({ params }: DeckDetailPageProps) {
  const { deckId } = await params;
  if (!UUID_RE.test(deckId)) {
    notFound();
  }

  const supabase = await createClient();

  // RLS scopes this to decks the user owns, so a foreign or missing id yields no
  // row → 404.
  const { data: deck } = await supabase
    .from("deck")
    .select("*")
    .eq("id", deckId)
    .maybeSingle<Deck>();

  if (!deck) {
    notFound();
  }

  const [languagesResult, cardsResult] = await Promise.all([
    supabase.from("language").select("code, name").order("name"),
    supabase
      .from("card")
      .select("*, card_tag(tag(id, name))")
      .eq("deck_id", deckId)
      .order("created_at", { ascending: false }),
  ]);

  const languages = (languagesResult.data ?? []) as Language[];
  const languageName = new Map(languages.map((l) => [l.code, l.name]));
  const displayLanguage = (code: string) => languageName.get(code) ?? code;

  // Flatten the nested tag links into a sorted tag list per card.
  const cards: CardWithTags[] = ((cardsResult.data ?? []) as CardQueryRow[]).map(
    ({ card_tag, ...card }) => ({
      ...card,
      tags: (card_tag ?? [])
        .map((link) => link.tag)
        .filter((tag): tag is Pick<Tag, "id" | "name"> => tag !== null)
        .sort((a, b) => a.name.localeCompare(b.name)),
    }),
  );

  const counts = { new: 0, learning: 0, mastered: 0 };
  for (const card of cards) {
    counts[card.status] += 1;
  }
  const total = cards.length;

  return (
    <div className="flex flex-col gap-6">
      <SetBreadcrumbLabel segment={deck.id} label={deck.name} />

      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">
                {deck.name}
              </h1>
              <Badge variant="outline">
                {displayLanguage(deck.source_language)} →{" "}
                {displayLanguage(deck.target_language)}
              </Badge>
            </div>
            {deck.description ? (
              <p className="max-w-2xl text-muted-foreground">
                {deck.description}
              </p>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" asChild>
              <Link href={`/vocabulary/decks/${deck.id}/import`}>
                <Upload className="h-4 w-4" />
                Import CSV
              </Link>
            </Button>
            <AddCardButton deckId={deck.id} />
            <DeckCardMenu
              deck={deck}
              languages={languages}
              cardCount={total}
              redirectTo="/vocabulary"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">{counts.new} new</Badge>
          <Badge variant="secondary">{counts.learning} learning</Badge>
          <Badge variant="secondary">{counts.mastered} mastered</Badge>
          <Badge variant="outline">
            {total} {total === 1 ? "card" : "cards"} total
          </Badge>
        </div>
      </div>

      {cards.length === 0 ? (
        <Card className="flex flex-col items-center gap-4 p-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            <Layers className="h-6 w-6 text-muted-foreground" />
          </div>
          <div className="grid gap-1">
            <CardTitle>No cards yet</CardTitle>
            <CardDescription className="max-w-sm">
              Add your first card to start building this deck, or{" "}
              <Link
                href={`/vocabulary/decks/${deck.id}/import`}
                className="font-medium text-foreground underline underline-offset-4"
              >
                import from a CSV
              </Link>
              .
            </CardDescription>
          </div>
          <AddCardButton deckId={deck.id} label="Add your first card" />
        </Card>
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Word</TableHead>
                <TableHead>Translation</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Tags</TableHead>
                <TableHead className="w-12">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {cards.map((card) => (
                <TableRow key={card.id}>
                  <TableCell className="font-medium">{card.word}</TableCell>
                  <TableCell>{card.translation}</TableCell>
                  <TableCell>
                    <StatusBadge status={card.status} />
                  </TableCell>
                  <TableCell>
                    {card.tags.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {card.tags.map((tag) => (
                          <Badge key={tag.id} variant="secondary">
                            {tag.name}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <CardRowMenu card={card} deckId={deck.id} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

const STATUS_VARIANT: Record<
  CardStatus,
  React.ComponentProps<typeof Badge>["variant"]
> = {
  new: "outline",
  learning: "secondary",
  mastered: "default",
};

const STATUS_LABEL: Record<CardStatus, string> = {
  new: "New",
  learning: "Learning",
  mastered: "Mastered",
};

function StatusBadge({ status }: { status: CardStatus }) {
  return <Badge variant={STATUS_VARIANT[status]}>{STATUS_LABEL[status]}</Badge>;
}
