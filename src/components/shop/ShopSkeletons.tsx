import React from "react";
import { Skeleton } from "../motion";

/** How many placeholder cards to render for the grids. */
const SKELETON_CARD_COUNT = 8;

/**
 * Responsive visibility for placeholder card `index`, mirroring the real grid
 * columns (1 on phone, 2 at sm, 3 at lg, 4 at xl) so the loading state is
 * about as tall as the loaded one without a wall of grey boxes on a phone.
 *
 * @param index - Zero-based placeholder index.
 * @returns Tailwind classes controlling when the placeholder shows.
 */
function visibilityFor(index: number): string {
  if (index < 2) {
    return "";
  }
  if (index < 6) {
    return "hidden sm:block";
  }
  return "hidden xl:block";
}

/**
 * Product-card-shaped placeholder: 5:7 card image, title, price, add button.
 * Decorative (aria-hidden); the grid wrapper announces loading.
 */
export function ProductCardSkeleton(): React.ReactElement {
  return (
    <div aria-hidden="true" className="overflow-hidden rounded-xl bg-white shadow-md">
      <Skeleton className="aspect-[5/7] w-full" />
      <div className="space-y-3 p-4">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-7 w-1/3" />
        <Skeleton className="h-11 w-full rounded-lg" />
      </div>
    </div>
  );
}

/**
 * Service-card-shaped placeholder: 16:9 image, title, price, action button.
 * Decorative (aria-hidden).
 */
export function ServiceCardSkeleton(): React.ReactElement {
  return (
    <div aria-hidden="true" className="overflow-hidden rounded-xl bg-white shadow-md">
      <Skeleton className="aspect-video w-full" />
      <div className="space-y-3 p-6">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-7 w-1/3" />
        <Skeleton className="h-11 w-full rounded-lg" />
      </div>
    </div>
  );
}

/** Props shared by the grid skeletons. */
type GridSkeletonProps = {
  /** Screen reader text announced while loading. */
  label: string;
};

/**
 * Card-shaped skeleton grid that replaces the lone spinner while products load.
 * Uses the same grid classes as ProductGrid so nothing jumps when data arrives.
 */
export function ProductGridSkeleton({ label }: GridSkeletonProps): React.ReactElement {
  return (
    <div role="status" aria-busy="true" className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      <span className="sr-only">{label}</span>
      {Array.from({ length: SKELETON_CARD_COUNT }, (_, index) => (
        <div key={index} className={visibilityFor(index)}>
          <ProductCardSkeleton />
        </div>
      ))}
    </div>
  );
}

/**
 * Card-shaped skeleton grid for the services list. Matches ServiceGrid columns.
 */
export function ServiceGridSkeleton({ label }: GridSkeletonProps): React.ReactElement {
  return (
    <div role="status" aria-busy="true" className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <span className="sr-only">{label}</span>
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className={index < 2 ? "" : index < 4 ? "hidden sm:block" : "hidden lg:block"}>
          <ServiceCardSkeleton />
        </div>
      ))}
    </div>
  );
}
