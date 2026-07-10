"use client";

import { useState } from "react";
import { Upload } from "lucide-react";

import { CsvImportSheet } from "@/components/app/csv-import-sheet";
import { Button } from "@/components/ui/button";

interface ImportCsvButtonProps {
  deckId: string;
  /** Button label. Defaults to "Import CSV" for the deck header. */
  label?: string;
  variant?: React.ComponentProps<typeof Button>["variant"];
}

/**
 * Opens the CSV import sheet. Sits next to `AddCardButton` in the deck header
 * (and backs the empty-state "import from a CSV" action), so the trigger
 * label/variant is configurable.
 */
export function ImportCsvButton({
  deckId,
  label = "Import CSV",
  variant = "outline",
}: ImportCsvButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)}>
        <Upload className="h-4 w-4" />
        {label}
      </Button>
      <CsvImportSheet deckId={deckId} open={open} onOpenChange={setOpen} />
    </>
  );
}
