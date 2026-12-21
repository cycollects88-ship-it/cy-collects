/**
 * "Signed in just now" hand-off between the Login page and the storefront Header
 * (AGENT-UX-02).
 *
 * Login ends with a full page reload (so auth + user_details hydrate cleanly), which
 * wipes React state. A short-lived sessionStorage flag survives the reload so the
 * header avatar can pop once and make "you are signed in" visible instead of implied.
 */

/** sessionStorage key for the flag. */
const SIGNED_IN_ARRIVAL_KEY = "cy-collects:signed-in-arrival";

/** How long after sign in the avatar pop may still play. */
const SIGNED_IN_ARRIVAL_MAX_AGE_MS = 30_000;

/**
 * Records that the user has just signed in. Safe to call when storage is blocked.
 */
export function markSignedInArrival(): void {
  try {
    globalThis.sessionStorage.setItem(SIGNED_IN_ARRIVAL_KEY, String(Date.now()));
  } catch {
    // Storage unavailable (private mode): the pop is optional, so ignore.
  }
}

/**
 * Reads and clears the flag.
 *
 * @returns True once per sign in, only if the flag is fresh (under 30 seconds old).
 */
export function consumeSignedInArrival(): boolean {
  try {
    const raw = globalThis.sessionStorage.getItem(SIGNED_IN_ARRIVAL_KEY);
    if (raw === null) {
      return false;
    }
    // Always clear so the pop never repeats.
    globalThis.sessionStorage.removeItem(SIGNED_IN_ARRIVAL_KEY);
    const stampedAt = Number(raw);
    if (!Number.isFinite(stampedAt)) {
      return false;
    }
    return Date.now() - stampedAt <= SIGNED_IN_ARRIVAL_MAX_AGE_MS;
  } catch {
    return false;
  }
}
