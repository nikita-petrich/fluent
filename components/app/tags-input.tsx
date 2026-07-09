"use client";

import { useRef, useState } from "react";
import { X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

interface TagsInputProps {
  id?: string;
  /** Committed tags (chips). */
  value: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
  /** Max length of a single tag — matches the DB `tag.name` check (<= 50). */
  maxTagLength?: number;
}

/**
 * A chip/tag input composed from shadcn `Badge` + `Input`. Type and press Enter
 * or comma to add a chip; Backspace on an empty field or the × button removes
 * one. A pending draft also commits on blur so a typed tag isn't lost on submit.
 * De-dupes case-insensitively, matching the server-side normalization.
 */
export function TagsInput({
  id,
  value,
  onChange,
  placeholder,
  maxTagLength = 50,
}: TagsInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState("");

  const commit = (raw: string) => {
    // Support typing/pasting several comma-separated tags at once.
    const additions = raw
      .split(",")
      .map((tag) => tag.trim())
      .filter((tag) => tag.length > 0 && tag.length <= maxTagLength);
    setDraft("");
    if (additions.length === 0) {
      return;
    }
    const next = [...value];
    for (const tag of additions) {
      if (!next.some((existing) => existing.toLowerCase() === tag.toLowerCase())) {
        next.push(tag);
      }
    }
    onChange(next);
  };

  const removeTag = (tag: string) => onChange(value.filter((t) => t !== tag));

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      commit(draft);
    } else if (event.key === "Backspace" && draft === "" && value.length > 0) {
      removeTag(value[value.length - 1]);
    }
  };

  return (
    <div
      className="flex min-h-10 w-full flex-wrap items-center gap-1.5 rounded-md border border-input bg-transparent px-3 py-1.5 text-sm focus-within:ring-1 focus-within:ring-ring"
      onClick={() => inputRef.current?.focus()}
    >
      {value.map((tag) => (
        <Badge key={tag} variant="secondary" className="gap-1 pr-1">
          {tag}
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              removeTag(tag);
            }}
            aria-label={`Remove ${tag}`}
            className="rounded-sm opacity-70 transition-opacity hover:opacity-100"
          >
            <X className="size-3" />
          </button>
        </Badge>
      ))}
      <Input
        ref={inputRef}
        id={id}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={() => commit(draft)}
        maxLength={maxTagLength}
        placeholder={value.length === 0 ? placeholder : undefined}
        className="h-6 w-auto min-w-[8ch] flex-1 border-0 bg-transparent p-0 shadow-none focus-visible:ring-0"
      />
    </div>
  );
}
