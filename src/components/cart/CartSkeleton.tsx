import React from "react";
import { Skeleton } from "../motion";

/**
 * Cart-shaped loading placeholder (header lines, three rows, summary card).
 * Replaces the lone full-page spinner. Decorative; the wrapper announces loading.
 */
export function CartSkeleton(): React.ReactElement {
  return (
    <div role="status" aria-busy="true" className="min-h-screen bg-gray-50 py-8">
      <span className="sr-only">Loading your cart</span>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 space-y-3">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-32" />
        </div>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="rounded-lg bg-white shadow-sm lg:col-span-2">
            {[0, 1, 2].map((key) => (
              <div key={key} className="flex gap-3 border-b border-gray-200 p-4 last:border-b-0 sm:gap-4 sm:p-6">
                <Skeleton className="h-24 w-16 shrink-0 sm:h-28 sm:w-20" />
                <div className="min-w-0 flex-1 space-y-3">
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-11 w-32" />
                </div>
              </div>
            ))}
          </div>
          <div className="space-y-4 rounded-lg bg-white p-6 shadow-sm lg:col-span-1">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-11 w-full rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default CartSkeleton;
