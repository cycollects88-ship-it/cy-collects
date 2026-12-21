import React from "react";

/** Props for Spinner. */
export type SpinnerProps = {
  /** Pixel size of the square icon. Default 16. */
  size?: number;
  /** When false the spinner keeps its space but is invisible (no layout jump). */
  visible?: boolean;
  /** Extra classes (color comes from currentColor). */
  className?: string;
};

/**
 * Inline spinner for use INSIDE buttons or after a ~400ms delay (loading
 * policy: skeleton first, spinner second). Decorative, so aria-hidden; pair it
 * with visible text. Reduced motion: the arc stops spinning and stays static.
 */
export function Spinner({ size = 16, visible = true, className = "" }: SpinnerProps): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={`shrink-0 transition-opacity duration-150 motion-reduce:transition-none ${
        visible ? "opacity-100" : "opacity-0"
      } animate-spin motion-reduce:animate-none ${className}`}
    >
      {/* Faint full ring so the shape reads even when not spinning */}
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.25" />
      {/* Bright quarter arc that does the spinning */}
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export default Spinner;
