import React from "react";

/** Props shared by the skeleton shapes. */
export type SkeletonProps = {
  /** Extra classes: set size and radius here (for example "h-4 w-24 rounded"). */
  className?: string;
};

/**
 * Base skeleton block: a soft brand-tinted box with a shimmer pass.
 * The shimmer animates transform only (see `.cy-skeleton` in index.css).
 * Reduced motion: the shimmer is removed and the box stays static.
 * Decorative, so aria-hidden; mark the loading region with aria-busy.
 */
export function Skeleton({ className = "" }: SkeletonProps): React.ReactElement {
  return <div aria-hidden="true" className={`cy-skeleton rounded-md bg-cy-brand/10 ${className}`} />;
}

/** Props for SkeletonText. */
export type SkeletonTextProps = SkeletonProps & {
  /** Number of lines. Default 3. */
  lines?: number;
};

/**
 * Paragraph-shaped placeholder; the last line is shorter like real text.
 */
export function SkeletonText({ lines = 3, className = "" }: SkeletonTextProps): React.ReactElement {
  // Guard against zero, negative, or fractional line counts.
  const count = Math.max(1, Math.floor(lines));
  return (
    <div aria-hidden="true" className={`space-y-2 ${className}`}>
      {Array.from({ length: count }, (_, index) => (
        <Skeleton key={index} className={`h-3 ${index === count - 1 && count > 1 ? "w-2/3" : "w-full"}`} />
      ))}
    </div>
  );
}

/**
 * Card-shaped placeholder (image box, title, two text lines) for product and
 * service grids. Matches the common 1:1 image card so there is little shift.
 */
export function SkeletonCard({ className = "" }: SkeletonProps): React.ReactElement {
  return (
    <div aria-hidden="true" className={`rounded-xl border border-cy-brand/10 bg-white p-3 ${className}`}>
      <Skeleton className="aspect-square w-full rounded-lg" />
      <Skeleton className="mt-3 h-4 w-3/4" />
      <SkeletonText lines={2} className="mt-2" />
    </div>
  );
}

/**
 * Row-shaped placeholder (thumb, two lines, trailing chip) for order and
 * packing lists.
 */
export function SkeletonRow({ className = "" }: SkeletonProps): React.ReactElement {
  return (
    <div aria-hidden="true" className={`flex items-center gap-3 py-3 ${className}`}>
      <Skeleton className="h-11 w-11 shrink-0 rounded-lg" />
      <div className="min-w-0 flex-1 space-y-2">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-1/3" />
      </div>
      <Skeleton className="h-6 w-14 shrink-0 rounded-full" />
    </div>
  );
}

export default Skeleton;
