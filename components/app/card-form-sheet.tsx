"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { createCard, updateCard } from "@/actions/card";
import { TagsInput } from "@/components/app/tags-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { CardWithTags } from "@/types/card";

const TEXT_MAX = 200;
const SENTENCE_MAX = 500;

interface CardFormValues {
  word: string;
  translation: string;
  synonym1: string;
  synonym2: string;
  example1: string;
  example1Translation: string;
  example2: string;
  example2Translation: string;
  example3: string;
  example3Translation: string;
  tags: string[];
}

type FieldErrors = Partial<Record<keyof CardFormValues, string>>;

const EMPTY_VALUES: CardFormValues = {
  word: "",
  translation: "",
  synonym1: "",
  synonym2: "",
  example1: "",
  example1Translation: "",
  example2: "",
  example2Translation: "",
  example3: "",
  example3Translation: "",
  tags: [],
};

// Map a card row (snake_case, with resolved tags) into editable form values.
// Optional fields are null in the DB; the form edits them as empty strings.
function valuesFromCard(card: CardWithTags): CardFormValues {
  return {
    word: card.word,
    translation: card.translation,
    synonym1: card.synonym_1 ?? "",
    synonym2: card.synonym_2 ?? "",
    example1: card.example_1 ?? "",
    example1Translation: card.example_1_translation ?? "",
    example2: card.example_2 ?? "",
    example2Translation: card.example_2_translation ?? "",
    example3: card.example_3 ?? "",
    example3Translation: card.example_3_translation ?? "",
    tags: card.tags.map((tag) => tag.name),
  };
}

// Only word + translation are required; everything else is optional (the inputs
// cap length via maxLength, and the server enforces it too).
function validate(values: CardFormValues): FieldErrors {
  const errors: FieldErrors = {};
  if (!values.word.trim()) {
    errors.word = "Word is required.";
  }
  if (!values.translation.trim()) {
    errors.translation = "Translation is required.";
  }
  return errors;
}

interface CardFormSheetProps {
  mode: "create" | "edit";
  deckId: string;
  /** The card to edit; required when `mode === "edit"`. */
  card?: CardWithTags;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CardFormSheet({
  mode,
  deckId,
  card,
  open,
  onOpenChange,
}: CardFormSheetProps) {
  const router = useRouter();
  const [values, setValues] = useState<CardFormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isPending, startTransition] = useTransition();

  // Reset to the card's values (or blank) each time the sheet opens, so a reused
  // instance never shows stale input from a previous open.
  useEffect(() => {
    if (open) {
      setValues(mode === "edit" && card ? valuesFromCard(card) : EMPTY_VALUES);
      setErrors({});
    }
  }, [open, mode, card]);

  const setField = (key: keyof CardFormValues, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors = validate(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    startTransition(async () => {
      const result =
        mode === "create"
          ? await createCard({ deckId, ...values })
          : await updateCard({ id: card!.id, deckId, ...values });

      if (result.success) {
        toast.success(mode === "create" ? "Card added" : "Card updated");
        onOpenChange(false);
        // revalidatePath marks the cache stale; refresh re-renders the current
        // (dynamic) detail view so the new/edited card shows without a reload.
        router.refresh();
      } else if (result.field) {
        // Surface a server-side field error (e.g. duplicate word) inline.
        setErrors((prev) => ({ ...prev, [result.field!]: result.error }));
      } else {
        toast.error(result.error);
      }
    });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-xl">
        <SheetHeader className="border-b">
          <SheetTitle>{mode === "create" ? "Add card" : "Edit card"}</SheetTitle>
          <SheetDescription>
            {mode === "create"
              ? "Enter a word and its translation. Synonyms and examples are optional."
              : "Update this card. Only the word and translation are required."}
          </SheetDescription>
        </SheetHeader>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="grid flex-1 gap-5 overflow-y-auto p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                id="card-word"
                label="Word"
                value={values.word}
                onChange={(v) => setField("word", v)}
                error={errors.word}
                max={TEXT_MAX}
                autoFocus
              />
              <TextField
                id="card-translation"
                label="Translation"
                value={values.translation}
                onChange={(v) => setField("translation", v)}
                error={errors.translation}
                max={TEXT_MAX}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                id="card-synonym1"
                label="Synonym 1"
                value={values.synonym1}
                onChange={(v) => setField("synonym1", v)}
                error={errors.synonym1}
                max={TEXT_MAX}
                optional
              />
              <TextField
                id="card-synonym2"
                label="Synonym 2"
                value={values.synonym2}
                onChange={(v) => setField("synonym2", v)}
                error={errors.synonym2}
                max={TEXT_MAX}
                optional
              />
            </div>

            <ExampleGroup
              index={1}
              sentence={values.example1}
              translation={values.example1Translation}
              sentenceError={errors.example1}
              translationError={errors.example1Translation}
              onSentenceChange={(v) => setField("example1", v)}
              onTranslationChange={(v) => setField("example1Translation", v)}
            />
            <ExampleGroup
              index={2}
              sentence={values.example2}
              translation={values.example2Translation}
              sentenceError={errors.example2}
              translationError={errors.example2Translation}
              onSentenceChange={(v) => setField("example2", v)}
              onTranslationChange={(v) => setField("example2Translation", v)}
            />
            <ExampleGroup
              index={3}
              sentence={values.example3}
              translation={values.example3Translation}
              sentenceError={errors.example3}
              translationError={errors.example3Translation}
              onSentenceChange={(v) => setField("example3", v)}
              onTranslationChange={(v) => setField("example3Translation", v)}
            />

            <div className="grid gap-2">
              <Label htmlFor="card-tags">
                Tags <span className="text-muted-foreground">(optional)</span>
              </Label>
              <TagsInput
                id="card-tags"
                value={values.tags}
                onChange={(tags) => setValues((prev) => ({ ...prev, tags }))}
                placeholder="travel, verbs, chapter 1"
              />
              <p className="text-xs text-muted-foreground">
                Press Enter or comma to add a tag.
              </p>
            </div>
          </div>

          <SheetFooter className="flex-row justify-end border-t">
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
                  ? "Add card"
                  : "Save changes"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

interface TextFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  max: number;
  autoFocus?: boolean;
  optional?: boolean;
}

function TextField({
  id,
  label,
  value,
  onChange,
  error,
  max,
  autoFocus,
  optional,
}: TextFieldProps) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>
        {label}
        {optional ? (
          <span className="text-muted-foreground"> (optional)</span>
        ) : null}
      </Label>
      <Input
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={max}
        autoFocus={autoFocus}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn(error && "border-destructive")}
      />
      {error ? (
        <p id={`${id}-error`} className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

interface ExampleGroupProps {
  index: number;
  sentence: string;
  translation: string;
  sentenceError?: string;
  translationError?: string;
  onSentenceChange: (value: string) => void;
  onTranslationChange: (value: string) => void;
}

function ExampleGroup({
  index,
  sentence,
  translation,
  sentenceError,
  translationError,
  onSentenceChange,
  onTranslationChange,
}: ExampleGroupProps) {
  const sentenceId = `card-example-${index}`;
  const translationId = `card-example-${index}-translation`;
  return (
    <div className="grid gap-3 rounded-lg border p-3">
      <p className="text-sm font-medium">
        Example {index}
        <span className="text-muted-foreground"> (optional)</span>
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor={sentenceId} className="text-xs text-muted-foreground">
            Sentence
          </Label>
          <Textarea
            id={sentenceId}
            value={sentence}
            onChange={(event) => onSentenceChange(event.target.value)}
            maxLength={SENTENCE_MAX}
            rows={2}
            aria-invalid={sentenceError ? true : undefined}
            aria-describedby={sentenceError ? `${sentenceId}-error` : undefined}
            className={cn(sentenceError && "border-destructive")}
          />
          {sentenceError ? (
            <p id={`${sentenceId}-error`} className="text-xs text-destructive">
              {sentenceError}
            </p>
          ) : null}
        </div>
        <div className="grid gap-2">
          <Label
            htmlFor={translationId}
            className="text-xs text-muted-foreground"
          >
            Translation
          </Label>
          <Textarea
            id={translationId}
            value={translation}
            onChange={(event) => onTranslationChange(event.target.value)}
            maxLength={SENTENCE_MAX}
            rows={2}
            aria-invalid={translationError ? true : undefined}
            aria-describedby={
              translationError ? `${translationId}-error` : undefined
            }
            className={cn(translationError && "border-destructive")}
          />
          {translationError ? (
            <p id={`${translationId}-error`} className="text-xs text-destructive">
              {translationError}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
