"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

import { CardFormSheet } from "@/components/app/card-form-sheet";
import { Button } from "@/components/ui/button";

interface AddCardButtonProps {
  deckId: string;
  /** Button label. Defaults to "Add card" for the deck header. */
  label?: string;
  variant?: React.ComponentProps<typeof Button>["variant"];
}

/**
 * Opens the add-card sheet. Used in the deck header and the empty state, so the
 * trigger label/variant is configurable.
 */
export function AddCardButton({
  deckId,
  label = "Add card",
  variant = "default",
}: AddCardButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" />
        {label}
      </Button>
      <CardFormSheet
        mode="create"
        deckId={deckId}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}
