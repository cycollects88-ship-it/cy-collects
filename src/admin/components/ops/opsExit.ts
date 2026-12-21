/**
 * Exit-cascade helpers shared by the ops list components (AGENT-UX-08).
 *
 * A list wraps its cards in framer-motion `AnimatePresence` and passes an
 * `OpsExitCustom` as its `custom` prop. Each `PackingBagCard` reads its own
 * delay from that map when it leaves, so a bulk action resolves as a short
 * cascade instead of every row vanishing on the same frame.
 */

/** Value handed to `AnimatePresence custom` so leaving cards know their delay. */
export type OpsExitCustom = {
  /** Exit delay in milliseconds, keyed by the card `itemId`. */
  delaysMs: ReadonlyMap<string, number>;
};

/** Options for `buildCascadeDelays`. */
export type CascadeOptions = {
  /** Gap between consecutive rows in ms. Default 30. */
  stepMs?: number;
  /** Only this many rows get a growing delay; the rest share the last one. Default 8. */
  cap?: number;
};

/** Shared empty value so lists with no cascade do not allocate. */
export const NO_EXIT_CASCADE: OpsExitCustom = { delaysMs: new Map<string, number>() };

/**
 * Builds a stepped exit delay per id. The first `cap` rows animate one after
 * another (`stepMs` apart). Rows after the cap get the same delay as the last
 * animated row, so a 100 row batch still resolves in about a quarter second.
 *
 * @param ids - Ids in the order they should resolve.
 * @param options - Step and cap overrides.
 * @returns A custom value for `AnimatePresence`.
 */
export function buildCascadeDelays(
  ids: ReadonlyArray<string>,
  options: CascadeOptions = {}
): OpsExitCustom {
  const stepMs = options.stepMs ?? 30;
  const cap = Math.max(1, options.cap ?? 8);
  const delaysMs = new Map<string, number>();
  ids.forEach((id, index) => {
    delaysMs.set(id, Math.min(index, cap - 1) * stepMs);
  });
  return { delaysMs };
}

/**
 * Narrowing guard: framer-motion types `custom` loosely, so cards check it.
 *
 * @param value - The raw custom value from the presence context.
 * @returns True when it is an `OpsExitCustom`.
 */
export function isOpsExitCustom(value: unknown): value is OpsExitCustom {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  return "delaysMs" in value && value.delaysMs instanceof Map;
}

/**
 * Reads the exit delay (ms) for one card from a raw presence `custom` value.
 *
 * @param custom - Raw value from `AnimatePresence custom`.
 * @param itemId - The card id.
 * @returns Delay in ms, 0 when unknown.
 */
export function exitDelayFor(custom: unknown, itemId: string): number {
  if (!isOpsExitCustom(custom)) {
    return 0;
  }
  return custom.delaysMs.get(itemId) ?? 0;
}
