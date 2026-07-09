"use client";

import { useEffect } from "react";

import { useBreadcrumbLabels } from "@/components/app/breadcrumb-context";

/**
 * Registers a friendly breadcrumb label for a path segment while mounted, then
 * clears it on unmount. Rendered by a route (e.g. the deck detail page) so the
 * app header shows the deck name in place of the raw UUID segment. Renders
 * nothing.
 */
export function SetBreadcrumbLabel({
  segment,
  label,
}: {
  segment: string;
  label: string;
}) {
  const ctx = useBreadcrumbLabels();
  // Depend on the stable setter callbacks, NOT the whole context value: the
  // provider recreates `ctx` on every label change, so depending on `ctx` here
  // would re-run this effect (clear → set) in an infinite loop.
  const setLabel = ctx?.setLabel;
  const clearLabel = ctx?.clearLabel;

  useEffect(() => {
    if (!setLabel || !clearLabel) return;
    setLabel(segment, label);
    return () => clearLabel(segment);
  }, [setLabel, clearLabel, segment, label]);

  return null;
}
