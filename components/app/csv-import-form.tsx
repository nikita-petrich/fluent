"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  CloudUpload,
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
import { cn } from "@/lib/utils";
import type { ImportSummary } from "@/types/import";

// Human-readable file size for the selected-file card.
function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  return kb < 1024 ? `${kb.toFixed(1)} KB` : `${(kb / 1024).toFixed(1)} MB`;
}

const TEMPLATE_HREF = "/fluent-card-import-template.csv";

interface CsvImportFormProps {
  deckId: string;
}

export function CsvImportForm({ deckId }: CsvImportFormProps) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [isPending, startTransition] = useTransition();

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
        toast.success(
          `Imported ${added} ${added === 1 ? "card" : "cards"}.`,
        );
      } else {
        toast.info("No cards were imported.");
      }
      // Refresh so the deck list / counts reflect the new cards on navigation.
      router.refresh();
    });
  };

  const resetForImportAnother = () => {
    setSummary(null);
    setFile(null);
  };

  if (summary) {
    return (
      <ImportSummaryView
        summary={summary}
        deckId={deckId}
        onImportAnother={resetForImportAnother}
      />
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <FileDropzone file={file} onFile={setFile} disabled={isPending} />

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={isPending || !file}>
          <Upload className="h-4 w-4" />
          {isPending ? "Importing…" : "Import"}
        </Button>
        <Button type="button" variant="outline" asChild>
          <a href={TEMPLATE_HREF} download>
            <Download className="h-4 w-4" />
            Download template
          </a>
        </Button>
      </div>

      <Rules />
    </form>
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
          <span className="text-primary">Click to upload</span> or drag and drop
        </p>
        <p className="text-xs text-muted-foreground">
          CSV file · UTF-8 · up to 1 MB and 500 rows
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
          Every column <span className="font-medium">except “tags”</span> is
          required on each row. Rows missing a required field are reported as
          errors.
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
  deckId: string;
  onImportAnother: () => void;
}

function ImportSummaryView({
  summary,
  deckId,
  onImportAnother,
}: ImportSummaryViewProps) {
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

      {errors.length > 0 ? (
        <DetailList title={`Errors (${errors.length})`} defaultOpen>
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

      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <Link href={`/vocabulary/decks/${deckId}`}>Back to deck</Link>
        </Button>
        <Button variant="outline" onClick={onImportAnother}>
          <FileUp className="h-4 w-4" />
          Import another file
        </Button>
      </div>
    </div>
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
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details open={defaultOpen} className="rounded-lg border">
      <summary className="cursor-pointer select-none px-4 py-3 text-sm font-medium">
        {title}
      </summary>
      <ul className="space-y-1 border-t px-4 py-3 text-sm">{children}</ul>
    </details>
  );
}
