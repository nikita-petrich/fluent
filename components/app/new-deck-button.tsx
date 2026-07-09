"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

import { DeckFormDialog } from "@/components/app/deck-form-dialog";
import { Button } from "@/components/ui/button";
import type { Language } from "@/types/language";

interface NewDeckButtonProps {
  /** Full language list passed through to the dialog's pickers. */
  languages: Language[];
  /** Button label. Defaults to "New deck" for the page header. */
  label?: string;
  variant?: React.ComponentProps<typeof Button>["variant"];
}

/**
 * Opens the create-deck dialog. Used both in the page header and the empty
 * state, so the trigger label/variant is configurable.
 */
export function NewDeckButton({
  languages,
  label = "New deck",
  variant = "default",
}: NewDeckButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" />
        {label}
      </Button>
      <DeckFormDialog
        mode="create"
        languages={languages}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}
