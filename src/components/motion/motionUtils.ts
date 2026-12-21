import { useEffect, useRef } from "react";
import type { RefObject } from "react";

/**
 * Clamps a number into the 0..1 range.
 * Non-finite input (NaN, Infinity) collapses to 0 so progress UI never breaks.
 *
 * @param value - Any number.
 * @returns A finite number between 0 and 1 inclusive.
 */
export function clamp01(value: number): number {
  // Guard against NaN and Infinity before comparing.
  if (!Number.isFinite(value)) {
    return 0;
  }
  if (value < 0) {
    return 0;
  }
  if (value > 1) {
    return 1;
  }
  return value;
}

/**
 * Converts a 6 digit hex color (with or without "#") into an rgba() string.
 * Falls back to a transparent color when the hex is malformed.
 *
 * @param hex - Color such as "#7D78A3".
 * @param alpha - Opacity from 0 to 1 (clamped).
 * @returns A CSS rgba() string.
 */
export function hexToRgba(hex: string, alpha: number): string {
  const cleaned = hex.trim().replace(/^#/, "");
  // Only accept exactly six hex digits; anything else is a caller bug.
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return "rgba(0, 0, 0, 0)";
  }
  const red = parseInt(cleaned.slice(0, 2), 16);
  const green = parseInt(cleaned.slice(2, 4), 16);
  const blue = parseInt(cleaned.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${clamp01(alpha)})`;
}

/**
 * Keeps a ref pointed at the latest value so timers and listeners can read
 * fresh props without re-subscribing (avoids stale closures and effect churn).
 *
 * @param value - The value to track.
 * @returns A ref whose `.current` is the value from the most recent render.
 */
export function useLatest<T>(value: T): RefObject<T> {
  const ref = useRef<T>(value);
  // Runs after every render so the ref always matches the committed props.
  useEffect(() => {
    ref.current = value;
  });
  return ref;
}
