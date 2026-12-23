/**
 * Helpers for reading a Supabase password-recovery callback from the current URL.
 *
 * Implicit-flow links put tokens in the hash (`#access_token=...&type=recovery`).
 * PKCE links put a one-time `code` on the query string. Expired or reused links
 * come back with `error` / `error_code` instead of a session.
 */

/** Location fields needed to inspect a recovery callback. */
export interface RecoveryLocation {
  hash: string;
  search: string;
}

/**
 * Reads hash and search from the current window, or empty strings off-DOM.
 *
 * @returns The live location fields.
 */
function readLiveLocation(): RecoveryLocation {
  if (typeof globalThis.location === "undefined") {
    return { hash: "", search: "" };
  }
  return {
    hash: globalThis.location.hash,
    search: globalThis.location.search,
  };
}

/**
 * Snapshot taken when this module first loads. Supabase later strips recovery
 * tokens from the address bar, so later checks must still see the original URL.
 */
const startupLocation: RecoveryLocation = readLiveLocation();

/** Pathname at first load, used to keep the snapshot only on that landing. */
const startupPathname: string =
  typeof globalThis.location === "undefined" ? "" : globalThis.location.pathname;

/**
 * After the user leaves `/reset-password`, ignore the first-load snapshot so a
 * later visit is treated as a fresh request form.
 */
let snapshotReleased = false;

/**
 * True when hash or search still describes a recovery callback or auth error.
 *
 * @param location - Hash and search to inspect.
 * @returns Whether the location is a recovery callback.
 */
function locationHasAuthCallback(location: RecoveryLocation): boolean {
  return isPasswordRecoveryUrl(location) || hasAuthCallbackError(location);
}

/**
 * Prefers the live URL when it still has callback params; otherwise uses the
 * startup snapshot from before Supabase cleaned the address bar.
 *
 * @returns Location fields that still describe the recovery callback, if any.
 */
export function getAuthCallbackLocation(): RecoveryLocation {
  const live = readLiveLocation();
  if (locationHasAuthCallback(live)) {
    return live;
  }

  const livePathname: string =
    typeof globalThis.location === "undefined" ? "" : globalThis.location.pathname;

  if (
    !snapshotReleased &&
    livePathname === startupPathname &&
    locationHasAuthCallback(startupLocation)
  ) {
    return startupLocation;
  }

  return live;
}

/**
 * Drop the first-load snapshot after leaving the reset page. React Strict Mode
 * remounts on the same path, so the snapshot stays until the path actually changes.
 */
export function releaseAuthCallbackSnapshotIfLeftResetPage(): void {
  if (typeof globalThis.location === "undefined") {
    return;
  }
  if (globalThis.location.pathname !== "/reset-password") {
    snapshotReleased = true;
  }
}

/**
 * Copies search params, then fills any missing keys from the hash.
 * Hash values win only when the query string does not already have that key.
 *
 * @param location - Current page hash and search string.
 * @returns Combined auth callback parameters.
 */
export function readAuthCallbackParams(location: RecoveryLocation): URLSearchParams {
  const search = location.search.startsWith("?") ? location.search.slice(1) : location.search;
  const hash = location.hash.startsWith("#") ? location.hash.slice(1) : location.hash;
  const params = new URLSearchParams(search);
  const hashParams = new URLSearchParams(hash);

  hashParams.forEach((value: string, key: string) => {
    if (!params.has(key)) {
      params.set(key, value);
    }
  });

  return params;
}

/**
 * True when the URL looks like a password recovery callback.
 *
 * @param location - Current page hash and search string.
 * @returns Whether this page should wait for a recovery session.
 */
export function isPasswordRecoveryUrl(location: RecoveryLocation): boolean {
  const params = readAuthCallbackParams(location);
  if (params.get("type") === "recovery") {
    return true;
  }
  if (params.has("code")) {
    return true;
  }
  if (params.has("access_token") && params.has("refresh_token")) {
    return true;
  }
  return false;
}

/**
 * True when Supabase redirected back with an auth error instead of a session.
 *
 * @param location - Current page hash and search string.
 * @returns Whether the callback URL contains an error.
 */
export function hasAuthCallbackError(location: RecoveryLocation): boolean {
  const params = readAuthCallbackParams(location);
  return params.has("error") || params.has("error_code") || params.has("error_description");
}
