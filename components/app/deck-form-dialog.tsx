"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";

import { createDeck, updateDeck } from "@/actions/deck";
import { LanguageCombobox } from "@/components/app/language-combobox";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { Deck } from "@/types/deck";
import type { Language } from "@/types/language";

const NAME_MAX = 100;
const DESCRIPTION_MAX = 500;

interface FieldErrors {
  name?: string;
  sourceLanguage?: string;
  targetLanguage?: string;
  description?: string;
}

interface DeckFormDialogProps {
  mode: "create" | "edit";
  /** The deck to edit; required when `mode === "edit"`. */
  deck?: Deck;
  /** Full language list for the pickers (ISO code + name). */
  languages: Language[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function validate(
  name: string,
  sourceLanguage: string,
  targetLanguage: string,
  description: string,
): FieldErrors {
  const errors: FieldErrors = {};

  if (!name.trim()) {
    errors.name = "Deck name is required.";
  } else if (name.trim().length > NAME_MAX) {
    errors.name = `Deck name must be ${NAME_MAX} characters or fewer.`;
  }

  if (!sourceLanguage) {
    errors.sourceLanguage = "Please select a source language.";
  }

  if (!targetLanguage) {
    errors.targetLanguage = "Please select a target language.";
  } else if (sourceLanguage && sourceLanguage === targetLanguage) {
    errors.targetLanguage = "Source and target languages must be different.";
  }

  if (description.trim().length > DESCRIPTION_MAX) {
    errors.description = `Description must be ${DESCRIPTION_MAX} characters or fewer.`;
  }

  return errors;
}

export function DeckFormDialog({
  mode,
  deck,
  languages,
  open,
  onOpenChange,
}: DeckFormDialogProps) {
  const [name, setName] = useState("");
  const [sourceLanguage, setSourceLanguage] = useState("");
  const [targetLanguage, setTargetLanguage] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isPending, startTransition] = useTransition();

  // Reset the form to the deck's values (or blank) each time the dialog opens,
  // so a reused instance never shows stale input from a previous open.
  useEffect(() => {
    if (open) {
      setName(deck?.name ?? "");
      setSourceLanguage(deck?.source_language ?? "");
      setTargetLanguage(deck?.target_language ?? "");
      setDescription(deck?.description ?? "");
      setErrors({});
    }
  }, [open, deck]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors = validate(name, sourceLanguage, targetLanguage, description);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    startTransition(async () => {
      const result =
        mode === "create"
          ? await createDeck({ name, sourceLanguage, targetLanguage, description })
          : await updateDeck({
              id: deck!.id,
              name,
              sourceLanguage,
              targetLanguage,
              description,
            });

      if (result.success) {
        toast.success(mode === "create" ? "Deck created" : "Deck updated");
        onOpenChange(false);
      } else {
        toast.error(result.error);
      }
    });
  };

  const clearError = (field: keyof FieldErrors) => {
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "New deck" : "Edit deck"}
          </DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Name your deck and choose the language pair you'll study."
              : "Update your deck's details."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} noValidate className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="deck-name">Name</Label>
            <Input
              id="deck-name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                clearError("name");
              }}
              placeholder="Spanish A1"
              maxLength={NAME_MAX}
              required
              autoFocus
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? "deck-name-error" : undefined}
              className={cn(errors.name && "border-destructive")}
            />
            {errors.name ? (
              <p id="deck-name-error" className="text-xs text-destructive">
                {errors.name}
              </p>
            ) : null}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="deck-source">Source language</Label>
              <LanguageCombobox
                id="deck-source"
                languages={languages}
                value={sourceLanguage}
                onChange={(code) => {
                  setSourceLanguage(code);
                  clearError("sourceLanguage");
                  clearError("targetLanguage");
                }}
                placeholder="Select source"
                invalid={Boolean(errors.sourceLanguage)}
                describedBy={
                  errors.sourceLanguage ? "deck-source-error" : undefined
                }
              />
              {errors.sourceLanguage ? (
                <p id="deck-source-error" className="text-xs text-destructive">
                  {errors.sourceLanguage}
                </p>
              ) : null}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="deck-target">Target language</Label>
              <LanguageCombobox
                id="deck-target"
                languages={languages}
                value={targetLanguage}
                onChange={(code) => {
                  setTargetLanguage(code);
                  clearError("targetLanguage");
                }}
                placeholder="Select target"
                invalid={Boolean(errors.targetLanguage)}
                describedBy={
                  errors.targetLanguage ? "deck-target-error" : undefined
                }
              />
              {errors.targetLanguage ? (
                <p id="deck-target-error" className="text-xs text-destructive">
                  {errors.targetLanguage}
                </p>
              ) : null}
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="deck-description">
              Description{" "}
              <span className="text-muted-foreground">(optional)</span>
            </Label>
            <Textarea
              id="deck-description"
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
                clearError("description");
              }}
              placeholder="Everyday beginner vocabulary for travel and conversation."
              maxLength={DESCRIPTION_MAX}
              rows={3}
              aria-invalid={errors.description ? true : undefined}
              aria-describedby={
                errors.description ? "deck-description-error" : undefined
              }
              className={cn(errors.description && "border-destructive")}
            />
            {errors.description ? (
              <p id="deck-description-error" className="text-xs text-destructive">
                {errors.description}
              </p>
            ) : null}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending
                ? "Saving…"
                : mode === "create"
                  ? "Create deck"
                  : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
