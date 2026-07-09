import { Skeleton } from "@/components/ui/skeleton";

// Mirrors the CSV import page: heading, dropzone, and action buttons.
export default function ImportLoading() {
  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-4 w-72" />
      </div>

      <div className="flex flex-col gap-6">
        <Skeleton className="h-40 w-full rounded-lg" />
        <div className="flex flex-wrap items-center gap-3">
          <Skeleton className="h-9 w-32" />
          <Skeleton className="h-9 w-40" />
        </div>
      </div>
    </div>
  );
}
