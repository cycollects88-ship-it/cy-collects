/**
 * Shared Tailwind class strings for the storefront auth pages and Profile
 * (AGENT-UX-02). Keeping them in one place keeps Login, Register, Reset
 * password and Profile identical in size and colour.
 *
 * Rules baked in:
 * - Inputs are always 16px (`text-base`) so iOS Safari never zooms on focus.
 * - Inputs and primary buttons are at least 44px tall (`min-h-touch`).
 * - Primary colour is the CY brand purple (`cy-brand`), not indigo.
 */

/** Text input: 16px, 44px tall, brand focus ring. */
export const AUTH_INPUT_CLASS: string = [
  "block w-full min-h-touch rounded-lg border border-gray-300 bg-white px-3 py-2.5",
  "text-base text-gray-900 placeholder-gray-500 transition-colors duration-150",
  "focus:border-cy-brand focus:outline-none focus:ring-2 focus:ring-cy-brand/40",
].join(" ");

/** Extra input classes for an invalid field: a calm rose tint, never a harsh red. */
export const AUTH_INPUT_INVALID_CLASS: string =
  "border-rose-300 focus:border-rose-400 focus:ring-rose-200";

/** Read-only input (for example the Profile email). */
export const AUTH_INPUT_READONLY_CLASS: string = [
  "block w-full min-h-touch cursor-not-allowed rounded-lg border border-gray-300 bg-gray-100",
  "px-3 py-2.5 text-base text-gray-600 md:text-sm",
].join(" ");

/** Primary call to action (apply to ButtonMorph via className). Full width by default. */
export const AUTH_PRIMARY_BUTTON_CLASS: string = [
  "w-full rounded-lg bg-cy-brand px-4 py-2.5 text-base font-semibold text-white",
  "hover:bg-cy-deep focus:outline-none focus-visible:ring-2 focus-visible:ring-cy-brand",
  "focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
].join(" ");

/** Inline text link in brand colour. */
export const AUTH_LINK_CLASS: string =
  "font-medium text-cy-deep underline-offset-2 hover:text-cy-brand hover:underline";
