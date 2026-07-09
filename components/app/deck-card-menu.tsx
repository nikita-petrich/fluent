"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MoreVertical, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { deleteDeck } from "@/actions/deck";
import { DeckFormDialog } from "@/components/app/deck-form-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { Deck } from "@/types/deck";
import type { Language } from "@/types/language";

/**
 * Per-deck actions menu: Edit (opens the shared form dialog prefilled) and
 * Delete (behind an AlertDialog confirmation). The dialogs are controlled
 * siblings of the menu so they survive the menu closing on select.
 *
 * `cardCount`, when provided, enriches the delete confirmation copy. `redirectTo`
 * navigates there after a successful delete — used by the deck detail page,
 * which can't stay on a deck that no longer exists; the grid omits it and
 * relies on revalidation instead.
 */
export function DeckCardMenu({
  deck,
  languages,
  cardCount,
  redirectTo,
}: {
  deck: Deck;
  languages: Language[];
  cardCount?: number;
  redirectTo?: string;
}) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isDeleting, startDeleteTransition] = useTransition();

  const handleDelete = () => {
    startDeleteTransition(async () => {
      const result = await deleteDeck({ id: deck.id });
      if (result.success) {
        toast.success("Deck deleted");
        if (redirectTo) {
          router.push(redirectTo);
        } else {
          setDeleteOpen(false);
        }
      } else {
        toast.error(result.error);
      }
    });
  };

  // "This permanently deletes the deck and all N of its cards." when the count
  // is known; otherwise the generic phrasing.
  const deleteDescription =
    cardCount && cardCount > 0
      ? `This permanently deletes the deck and all ${cardCount} of its ${
          cardCount === 1 ? "card" : "cards"
        }. This can’t be undone.`
      : "This permanently deletes the deck and all of its cards. This can’t be undone.";

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0 text-muted-foreground"
          >
            <MoreVertical className="h-4 w-4" />
            <span className="sr-only">Deck actions</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setEditOpen(true)}>
            <Pencil className="h-4 w-4" />
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => setDeleteOpen(true)}
            className="text-destructive focus:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <DeckFormDialog
        mode="edit"
        deck={deck}
        languages={languages}
        open={editOpen}
        onOpenChange={setEditOpen}
      />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deck.name}”?</AlertDialogTitle>
            <AlertDialogDescription>{deleteDescription}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                // Keep the dialog open while the delete runs; close on success.
                event.preventDefault();
                handleDelete();
              }}
              disabled={isDeleting}
              className={cn(
                "bg-destructive text-destructive-foreground hover:bg-destructive/90",
              )}
            >
              {isDeleting ? "Deleting…" : "Delete deck"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
