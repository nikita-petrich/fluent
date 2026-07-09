import { GraduationCap, Layers, SearchX, Upload } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { AddCardButton } from "@/components/app/add-card-button";
import { CardFilters } from "@/components/app/card-filters";
import { CardPagination } from "@/components/app/card-pagination";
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
import {
  buildFilterQuery,
  cardIdsWithAllTags,
  clampPage,
  pageRange,
  pageSummary,
  parseCardFilters,
  type RawSearchParams,
  sanitizeSearch,
  searchOrFilter,
  statusCounts,
  tagFacets,
  totalPages,
} from "@/lib/vocabulary/card-browsing";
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

// Rows from the deck's tag-facet query (card_tag joined to its card).
type FacetRow = { tag: Pick<Tag, "id" | "name"> | null };

interface DeckDetailPageProps {
  params: Promise<{ deckId: string }>;
  searchParams: Promise<RawSearchParams>;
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

// Flatten a card's nested tag links into a sorted tag list.
function toCardWithTags({ card_tag, ...card }: CardQueryRow): CardWithTags {
  return {
    ...card,
    tags: (card_tag ?? [])
      .map((link) => link.tag)
      .filter((tag): tag is Pick<Tag, "id" | "name"> => tag !== null)
      .sort((a, b) => a.name.localeCompare(b.name)),
  };
}

export default async function DeckDetailPage({
  params,
  searchParams,
}: DeckDetailPageProps) {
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

  const filters = parseCardFilters(await searchParams);
  const basePath = `/vocabulary/decks/${deck.id}`;

  // Deck-wide reads (independent of the active filters): language names, the
  // status breakdown shown as badges, the tag facets for the filter popover, and
  // the count of cards due now (for the Study button).
  const [languagesResult, statusRowsResult, facetLinksResult, dueResult] =
    await Promise.all([
      supabase.from("language").select("code, name").order("name"),
      supabase.from("card").select("status").eq("deck_id", deckId),
      supabase
        .from("card_tag")
        .select("tag(id, name), card!inner(deck_id)")
        .eq("card.deck_id", deckId),
      supabase
        .from("card")
        .select("id", { count: "exact", head: true })
        .eq("deck_id", deckId)
        .lte("due_date", new Date().toISOString()),
    ]);

  const dueCount = dueResult.count ?? 0;

  const languages = (languagesResult.data ?? []) as Language[];
  const languageName = new Map(languages.map((l) => [l.code, l.name]));
  const displayLanguage = (code: string) => languageName.get(code) ?? code;

  const deckCounts = statusCounts(
    (statusRowsResult.data ?? []) as { status: CardStatus }[],
  );
  const facets = tagFacets(
    (facetLinksResult.data ?? []) as unknown as FacetRow[],
  );

  // Resolve selected tag names to ids via the deck's facets. A selected tag not
  // used anywhere in this deck makes the AND-filter unsatisfiable (0 matches).
  const nameToId = new Map(facets.map((f) => [f.name.toLowerCase(), f.id]));
  const selectedTagIds = filters.tags
    .map((t) => nameToId.get(t.toLowerCase()))
    .filter((id): id is string => Boolean(id));
  const tagsUnsatisfiable = filters.tags.length > selectedTagIds.length;

  // candidateIds: null = no tag filter; [] = filtered but nothing carries all
  // selected tags; otherwise the ids that carry every selected tag (AND).
  let candidateIds: string[] | null = null;
  if (filters.tags.length > 0) {
    if (tagsUnsatisfiable) {
      candidateIds = [];
    } else {
      const { data } = await supabase
        .from("card_tag")
        .select("card_id, card!inner(deck_id)")
        .eq("card.deck_id", deckId)
        .in("tag_id", selectedTagIds);
      candidateIds = cardIdsWithAllTags(
        (data ?? []) as { card_id: string }[],
        selectedTagIds.length,
      );
    }
  }

  let cards: CardWithTags[] = [];
  let matchedCount = 0;

  // Skip the round-trip when the tag filter already guarantees no matches.
  if (!(candidateIds !== null && candidateIds.length === 0)) {
    const { from, to } = pageRange(filters.page);
    let query = supabase
      .from("card")
      .select("*, card_tag(tag(id, name))", { count: "exact" })
      .eq("deck_id", deckId);

    if (candidateIds !== null) query = query.in("id", candidateIds);
    if (filters.status !== "all") query = query.eq("status", filters.status);
    const cleaned = sanitizeSearch(filters.q);
    if (cleaned) query = query.or(searchOrFilter(cleaned));

    const { data, count } = await query
      .order("created_at", { ascending: false })
      .range(from, to);

    matchedCount = count ?? 0;
    cards = ((data ?? []) as CardQueryRow[]).map(toCardWithTags);
  }

  // Clamp an out-of-range page to the last real page (shareable/refreshable
  // URLs), then re-fetch on the redirect.
  const safePage = clampPage(filters.page, matchedCount);
  if (safePage !== filters.page) {
    const query = buildFilterQuery({ ...filters, page: safePage });
    redirect(query ? `${basePath}?${query}` : basePath);
  }

  const pages = totalPages(matchedCount);
  const summary = pageSummary(filters.page, matchedCount);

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
            <StudyButton
              deckId={deck.id}
              cardCount={deckCounts.total}
              dueCount={dueCount}
            />
            <Button variant="outline" asChild>
              <Link href={`${basePath}/import`}>
                <Upload className="h-4 w-4" />
                Import CSV
              </Link>
            </Button>
            <AddCardButton deckId={deck.id} />
            <DeckCardMenu
              deck={deck}
              languages={languages}
              cardCount={deckCounts.total}
              redirectTo="/vocabulary"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">{deckCounts.new} new</Badge>
          <Badge variant="secondary">{deckCounts.learning} learning</Badge>
          <Badge variant="secondary">{deckCounts.mastered} mastered</Badge>
          <Badge variant="outline">
            {deckCounts.total} {deckCounts.total === 1 ? "card" : "cards"} total
          </Badge>
        </div>
      </div>

      {deckCounts.total === 0 ? (
        <Card className="flex flex-col items-center gap-4 p-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            <Layers className="h-6 w-6 text-muted-foreground" />
          </div>
          <div className="grid gap-1">
            <CardTitle>No cards yet</CardTitle>
            <CardDescription className="max-w-sm">
              Add your first card to start building this deck, or{" "}
              <Link
                href={`${basePath}/import`}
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
        <div className="flex flex-col gap-4">
          <CardFilters
            facets={facets}
            selectedTags={filters.tags}
            q={filters.q}
            status={filters.status}
          />

          {matchedCount === 0 ? (
            <Card className="flex flex-col items-center gap-4 p-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                <SearchX className="h-6 w-6 text-muted-foreground" />
              </div>
              <div className="grid gap-1">
                <CardTitle>No cards match your filters</CardTitle>
                <CardDescription className="max-w-sm">
                  Try a different search or tag combination.
                </CardDescription>
              </div>
              <Button variant="outline" asChild>
                <Link href={basePath}>Clear filters</Link>
              </Button>
            </Card>
          ) : (
            <>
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
                        <TableCell className="font-medium">
                          {card.word}
                        </TableCell>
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

              <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
                <p className="text-sm text-muted-foreground">
                  {summary.from}–{summary.to} of {summary.total}{" "}
                  {summary.total === 1 ? "card" : "cards"}
                </p>
                <CardPagination
                  basePath={basePath}
                  page={filters.page}
                  totalPages={pages}
                  filters={{
                    tags: filters.tags,
                    q: filters.q,
                    status: filters.status,
                  }}
                />
              </div>
            </>
          )}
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

// Primary Study action for the deck header. Disabled (with a hint) when the deck
// has no cards; otherwise links to the study session and shows the due count.
function StudyButton({
  deckId,
  cardCount,
  dueCount,
}: {
  deckId: string;
  cardCount: number;
  dueCount: number;
}) {
  if (cardCount === 0) {
    return (
      <Button disabled title="Add cards to this deck before studying.">
        <GraduationCap className="h-4 w-4" />
        Study
      </Button>
    );
  }

  return (
    <Button asChild>
      <Link href={`/vocabulary/decks/${deckId}/study`}>
        <GraduationCap className="h-4 w-4" />
        Study
        {dueCount > 0 ? (
          <Badge
            variant="secondary"
            className="ml-1 px-1.5 text-xs tabular-nums"
          >
            {dueCount}
          </Badge>
        ) : null}
      </Link>
    </Button>
  );
}
