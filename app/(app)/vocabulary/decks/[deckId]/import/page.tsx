import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SetBreadcrumbLabel } from "@/components/app/set-breadcrumb-label";
import { CsvImportForm } from "@/components/app/csv-import-form";
import { createClient } from "@/lib/supabase/server";
import type { Deck } from "@/types/deck";

// Guard the dynamic segment before it reaches the DB — a non-UUID would raise a
// Postgres type error instead of a clean 404.
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface ImportPageProps {
  params: Promise<{ deckId: string }>;
}

export const metadata: Metadata = { title: "Import CSV" };

export default async function ImportPage({ params }: ImportPageProps) {
  const { deckId } = await params;
  if (!UUID_RE.test(deckId)) {
    notFound();
  }

  const supabase = await createClient();

  // RLS scopes this to decks the user owns, so a foreign or missing id 404s.
  const { data: deck } = await supabase
    .from("deck")
    .select("id, name")
    .eq("id", deckId)
    .maybeSingle<Pick<Deck, "id" | "name">>();

  if (!deck) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6">
      <SetBreadcrumbLabel segment={deck.id} label={deck.name} />

      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Import cards</h1>
        <p className="text-muted-foreground">
          Bulk-add cards to{" "}
          <span className="font-medium text-foreground">{deck.name}</span> from a
          CSV file.
        </p>
      </div>

      <CsvImportForm deckId={deck.id} />
    </div>
  );
}
