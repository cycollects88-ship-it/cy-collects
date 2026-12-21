import React from "react";
import { CheckDraw } from "../motion";

/** Props for FieldCheck. */
export type FieldCheckProps = {
  /** True when the field value is valid; the check draws in. */
  show: boolean;
};

/**
 * Small check drawn at the right edge of an input when its value looks valid, so
 * the form answers back as you type. Place it inside a `relative` wrapper and give
 * the input `pr-10`. Decorative (aria-hidden) and never blocks taps.
 * Reduced motion: the check simply appears (no draw).
 */
export function FieldCheck({ show }: FieldCheckProps): React.ReactElement {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-cy-brand"
    >
      <CheckDraw size={18} strokeWidth={3} play={show} />
    </span>
  );
}

export default FieldCheck;
