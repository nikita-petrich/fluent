"use client";

import { ChevronDown, GraduationCap } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { canUseMultipleChoice } from "@/lib/study/choices";
import type { StudyMode } from "@/types/study";

// The picker's three options, in display order, with the copy shown per row.
const MODE_OPTIONS: {
  mode: StudyMode;
  label: string;
  description: string;
}[] = [
  {
    mode: "flashcard",
    label: "Flashcard",
    description: "Flip the card and self-rate.",
  },
  {
    mode: "type",
    label: "Type",
    description: "Type the translation, auto-checked.",
  },
  {
    mode: "multiple_choice",
    label: "Multiple choice",
    description: "Pick the translation from 4 options.",
  },
];

/**
 * The deck-header Study control: a primary button that opens a menu of the three
 * study modes. When the deck has no cards the whole control is disabled; when it
 * has fewer than 4, multiple choice is disabled with a hint. Each enabled mode
 * links to the study route with `?mode=`.
 */
export function StudyModePicker({
  deckId,
  cardCount,
  dueCount,
}: {
  deckId: string;
  cardCount: number;
  dueCount: number;
}) {
  const basePath = `/vocabulary/decks/${deckId}/study`;
  const mcEnabled = canUseMultipleChoice(cardCount);

  if (cardCount === 0) {
    return (
      <Button disabled title="Add cards to this deck before studying.">
        <GraduationCap className="h-4 w-4" />
        Study
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button>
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
          <ChevronDown className="h-4 w-4 opacity-70" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        {MODE_OPTIONS.map(({ mode, label, description }) => {
          const disabled = mode === "multiple_choice" && !mcEnabled;
          if (disabled) {
            return (
              <DropdownMenuItem
                key={mode}
                disabled
                className="flex-col items-start gap-0.5"
              >
                <span>{label}</span>
                <span className="text-xs text-muted-foreground">
                  Add at least 4 cards to use multiple choice
                </span>
              </DropdownMenuItem>
            );
          }
          return (
            <DropdownMenuItem
              key={mode}
              asChild
              className="flex-col items-start gap-0.5"
            >
              <Link href={`${basePath}?mode=${mode}`}>
                <span>{label}</span>
                <span className="text-xs text-muted-foreground">
                  {description}
                </span>
              </Link>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
