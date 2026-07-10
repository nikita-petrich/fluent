"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  CloudUpload,
  Copy,
  Download,
  FileText,
  FileUp,
  SkipForward,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { importCards } from "@/actions/import";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { ImportSummary } from "@/types/import";

// Human-readable file size for the selected-file card.
function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  return kb < 1024 ? `${kb.toFixed(1)} KB` : `${(kb / 1024).toFixed(1)} MB`;
}

const TEMPLATE_HREF = "/fluent-card-import-template.csv";

interface CsvImportSheetProps {
  deckId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Side-panel CSV import. Mirrors the manual-add pattern (`CardFormSheet`): the
 * dropzone/rules and the result summary live in the Sheet body, and the whole
 * flow reuses the `importCards` action unchanged. Closing the Sheet stands in
 * for the old page's "Back to deck" navigation.
 */
export function CsvImportSheet({
  deckId,
  open,
  onOpenChange,
}: CsvImportSheetProps) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [isPending, startTransition] = useTransition();

  // Reset to a blank picker each time the sheet opens, so a reused instance
  // never shows a stale file or the previous run's summary.
  useEffect(() => {
    if (open) {
      setFile(null);
      setSummary(null);
    }
  }, [open]);

  // Paste-to-upload: while the dropzone flow is live (open, no summary, not
  // importing), a window-level paste accepts a copied .csv file or raw CSV text
  // — wherever focus is, matching GitHub/Notion. The `paste` event already
  // normalizes Ctrl+V / Cmd+V across OSes, so we never inspect modifier keys.
  // It lives here (not in FileDropzone) because the dropzone unmounts once a
  // file is selected; from here it can still replace the selection.
  useEffect(() => {
    if (!open || summary !== null || isPending) return;

    const onPaste = (event: ClipboardEvent) => {
      // Let a real editable field keep its native paste (none exist today).
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      const cd = event.clipboardData;
      if (!cd) return;

      // A pasted file wins over text.
      const pastedFile = cd.files[0];
      if (pastedFile) {
        const isCsv =
          pastedFile.name.toLowerCase().endsWith(".csv") ||
          pastedFile.type === "text/csv";
        event.preventDefault();
        if (!isCsv) {
          toast.error("Please paste a .csv file.");
          return;
        }
        setFile(pastedFile);
        return;
      }

      // Fall back to raw CSV text (e.g. copied from a spreadsheet). Any
      // non-empty text is wrapped as a .csv File; the server validates the
      // header and rows. A stray paste with nothing usable is ignored silently.
      const text = cd.getData("text/plain");
      if (!text.trim()) return;
      event.preventDefault();
      setFile(new File([text], "pasted.csv", { type: "text/csv" }));
    };

    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [open, summary, isPending]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file) {
      toast.error("Please choose a CSV file to import.");
      return;
    }

    const formData = new FormData();
    formData.set("deckId", deckId);
    formData.set("file", file);

    startTransition(async () => {
      const result = await importCards(formData);

      if (!result.success) {
        // A rejected file (bad header, too big, not CSV, no rows) is a single
        // clear error — not a summary.
        toast.error(result.error);
        return;
      }

      const { added } = result.data;
      setSummary(result.data);
      if (added > 0) {
        toast.success(`Imported ${added} ${added === 1 ? "card" : "cards"}.`);
      } else {
        toast.info("No cards were imported.");
      }
      // Refresh so the deck's card list and counts reflect the new cards.
      router.refresh();
    });
  };

  const resetForImportAnother = () => {
    setSummary(null);
    setFile(null);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-xl">
        <SheetHeader className="border-b">
          <SheetTitle>Import cards</SheetTitle>
          <SheetDescription>
            Bulk-add cards to this deck from a CSV file.
          </SheetDescription>
        </SheetHeader>

        {summary ? (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 overflow-y-auto p-4">
              <ImportSummaryView
                summary={summary}
                onImportAnother={resetForImportAnother}
              />
            </div>
            <SheetFooter className="flex-row justify-end border-t">
              <Button onClick={() => onOpenChange(false)}>Done</Button>
            </SheetFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <div className="flex flex-1 flex-col gap-6 overflow-y-auto p-4">
              <FileDropzone file={file} onFile={setFile} disabled={isPending} />
              <Rules />
            </div>

            <SheetFooter className="flex-row justify-end border-t">
              <Button type="button" variant="outline" asChild>
                <a href={TEMPLATE_HREF} download>
                  <Download className="h-4 w-4" />
                  Download template
                </a>
              </Button>
              <Button type="submit" disabled={isPending || !file}>
                <Upload className="h-4 w-4" />
                {isPending ? "Importing…" : "Import"}
              </Button>
            </SheetFooter>
          </form>
        )}
      </SheetContent>
    </Sheet>
  );
}

interface FileDropzoneProps {
  file: File | null;
  onFile: (file: File | null) => void;
  disabled?: boolean;
}

/**
 * Drag-and-drop CSV picker. Empty state is a dashed dropzone (click or drop);
 * once a file is chosen it renders a compact card with the name, size, and a
 * remove button. A `.csv`-only guard is applied client-side (the server
 * re-validates regardless).
 */
function FileDropzone({ file, onFile, disabled }: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const pick = (files: FileList | null) => {
    const next = files?.[0] ?? null;
    if (next && !next.name.toLowerCase().endsWith(".csv")) {
      toast.error("Please choose a .csv file.");
      return;
    }
    onFile(next);
  };

  if (file) {
    return (
      <div className="flex items-center gap-3 rounded-lg border p-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted">
          <FileText className="h-5 w-5 text-muted-foreground" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{file.name}</p>
          <p className="text-xs text-muted-foreground">
            {formatBytes(file.size)}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => onFile(null)}
          disabled={disabled}
          aria-label="Remove file"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled) setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setIsDragging(false);
        if (!disabled) pick(event.dataTransfer.files);
      }}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border border-dashed px-6 py-10 text-center transition-colors",
        "hover:bg-muted/50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
        isDragging && "border-primary bg-primary/5",
        disabled && "pointer-events-none opacity-60",
      )}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
        <CloudUpload className="h-6 w-6 text-muted-foreground" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium">
          <span className="text-primary">Click to upload</span> or drag, drop, or
          paste
        </p>
        <p className="text-xs text-muted-foreground">
          CSV file · UTF-8 · up to 8 MB and 5,000 rows
        </p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept=".csv"
        className="sr-only"
        disabled={disabled}
        onChange={(event) => pick(event.target.files)}
      />
    </div>
  );
}

function Rules() {
  return (
    <div className="rounded-lg border bg-muted/40 p-4 text-sm">
      <p className="mb-2 font-medium">Before you import</p>
      <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
        <li>
          The header row must match the template exactly (same column names, same
          order).
        </li>
        <li>
          Only <span className="font-medium">word</span> and{" "}
          <span className="font-medium">translation</span> are required on each
          row. Synonyms, examples, and tags are optional.
        </li>
        <li>
          Example sentences and their translations come as a pair — if you fill
          one, fill the other too.
        </li>
        <li>
          Duplicate words (already in this deck or repeated in the file) are
          skipped.
        </li>
        <li>
          Row numbers count the header as row 1, so the first data row is row 2.
        </li>
      </ul>
    </div>
  );
}

interface ImportSummaryViewProps {
  summary: ImportSummary;
  onImportAnother: () => void;
}

function ImportSummaryView({ summary, onImportAnother }: ImportSummaryViewProps) {
  const { added, skipped, errors } = summary;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <StatBlock
          label="Added"
          value={added}
          icon={<CheckCircle2 className="h-4 w-4 text-green-600" />}
        />
        <StatBlock
          label="Skipped"
          value={skipped.length}
          icon={<SkipForward className="h-4 w-4 text-amber-600" />}
        />
        <StatBlock
          label="Errors"
          value={errors.length}
          icon={<AlertCircle className="h-4 w-4 text-destructive" />}
        />
      </div>

      <div>
        <Button variant="outline" onClick={onImportAnother}>
          <FileUp className="h-4 w-4" />
          Import another file
        </Button>
      </div>

      {errors.length > 0 ? (
        <DetailList
          title={`Errors (${errors.length})`}
          defaultOpen
          action={
            <CopyButton
              text={errors.map((e) => `Row ${e.row}: ${e.message}`).join("\n")}
              label="Copy errors"
            />
          }
        >
          {errors.map((e) => (
            <li key={e.row} className="flex gap-2">
              <span className="shrink-0 font-medium">Row {e.row}</span>
              <span className="text-muted-foreground">{e.message}</span>
            </li>
          ))}
        </DetailList>
      ) : null}

      {skipped.length > 0 ? (
        <DetailList title={`Skipped duplicates (${skipped.length})`}>
          {skipped.map((s) => (
            <li key={s.row} className="flex gap-2">
              <span className="shrink-0 font-medium">Row {s.row}</span>
              <span className="text-muted-foreground">
                “{s.word}” already exists in this deck.
              </span>
            </li>
          ))}
        </DetailList>
      ) : null}
    </div>
  );
}

interface CopyButtonProps {
  text: string;
  label: string;
}

// Copies `text` to the clipboard, swapping the icon to a check for ~2s as
// feedback. Sits inside a <summary>, so it stops the click from toggling the
// <details> open/closed.
function CopyButton({ text, label }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn’t copy to clipboard.");
    }
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="h-7 w-7"
      onClick={handleCopy}
      aria-label={label}
    >
      {copied ? (
        <Check className="h-4 w-4 text-green-600" />
      ) : (
        <Copy className="h-4 w-4" />
      )}
    </Button>
  );
}

function StatBlock({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <Card>
      <CardContent className="flex items-center justify-between p-4">
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-2xl font-semibold tabular-nums">{value}</p>
        </div>
        {icon}
      </CardContent>
    </Card>
  );
}

function DetailList({
  title,
  defaultOpen,
  action,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <details open={defaultOpen} className="rounded-lg border">
      <summary className="flex cursor-pointer select-none items-center justify-between gap-2 px-4 py-2 text-sm font-medium">
        <span>{title}</span>
        {action}
      </summary>
      <ul className="space-y-1 border-t px-4 py-3 text-sm">{children}</ul>
    </details>
  );
}
