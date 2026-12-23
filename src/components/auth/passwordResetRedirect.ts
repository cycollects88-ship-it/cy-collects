/**
 * Builds the password-reset return URL for Supabase Auth emails.
 *
 * Local development keeps the current window origin so a reset requested on
 * localhost still opens the local `/reset-password` page. Every other host
 * uses a stable public site origin so production emails never send customers
 * back to a developer machine.
 */

import { PRODUCTION_SITE_ORIGIN } from "../../ops/types";

/** Path of the in-app reset / recovery page. */
export const PASSWORD_RESET_PATH = "/reset-password";

/**
 * Optional public origin override. CRA only inlines `REACT_APP_*` variables.
 * Leave unset in normal production; the locked origin is `https://www.cycollects.com`.
 */
export const PUBLIC_SITE_URL_ENV_NAME = "REACT_APP_PUBLIC_SITE_URL";

/** Inputs used to choose the reset-email origin. */
export interface PasswordResetRedirectInput {
  /** Current page hostname, for example `localhost` or `www.cycollects.com`. */
  hostname: string;
  /** Current page origin, for example `http://localhost:3000`. */
  origin: string;
  /** Optional configured public site URL from env. */
  configuredSiteUrl?: string;
}

/**
 * Removes trailing slashes from an origin or site URL.
 *
 * @param value - Origin or absolute site URL.
 * @returns The same URL without a trailing slash.
 */
function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/g, "");
}

/**
 * True when `hostname` is a loopback address used for local CRA development.
 *
 * @param hostname - `window.location.hostname` value.
 * @returns Whether the reset email should return to the local origin.
 */
export function isLocalAuthHostname(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase();
  return (
    normalized === "localhost" ||
    normalized === "127.0.0.1" ||
    normalized === "::1" ||
    normalized === "[::1]"
  );
}

/**
 * Accepts only absolute http(s) site URLs so a bad env value cannot leak into
 * the reset email.
 *
 * @param value - Candidate public site URL.
 * @returns A cleaned origin, or `null` when the value is unusable.
 */
export function parsePublicSiteOrigin(value: string | undefined): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    if (parsed.hostname.length === 0) {
      return null;
    }
    return stripTrailingSlash(parsed.origin);
  } catch {
    return null;
  }
}

/**
 * Chooses the origin that a password-reset email should send the customer to.
 *
 * @param input - Current host plus an optional configured public site URL.
 * @returns Origin without a trailing slash.
 */
export function resolvePasswordResetOrigin(input: PasswordResetRedirectInput): string {
  if (isLocalAuthHostname(input.hostname)) {
    const localOrigin = parsePublicSiteOrigin(input.origin);
    if (localOrigin !== null) {
      return localOrigin;
    }
  }

  const configuredOrigin = parsePublicSiteOrigin(input.configuredSiteUrl);
  if (configuredOrigin !== null) {
    return configuredOrigin;
  }

  return PRODUCTION_SITE_ORIGIN;
}

/**
 * Reads the live browser location, or empty strings when running off-DOM.
 *
 * @returns Hostname and origin for the current page.
 */
function readLiveLocation(): Pick<PasswordResetRedirectInput, "hostname" | "origin"> {
  if (typeof globalThis.location === "undefined") {
    return { hostname: "", origin: "" };
  }

  return {
    hostname: globalThis.location.hostname,
    origin: globalThis.location.origin,
  };
}

/**
 * Absolute `/reset-password` URL passed to `resetPasswordForEmail({ redirectTo })`.
 *
 * Localhost keeps the current origin. Production, preview, and any other host
 * use `REACT_APP_PUBLIC_SITE_URL` when it is a valid http(s) URL, otherwise
 * `https://www.cycollects.com`.
 *
 * @param input - Optional overrides for tests. Live location and env are used when omitted.
 * @returns Absolute reset-password URL.
 */
export function getPasswordResetRedirectUrl(
  input?: Partial<PasswordResetRedirectInput>
): string {
  const liveLocation = readLiveLocation();
  const hostname = input?.hostname ?? liveLocation.hostname;
  const origin = input?.origin ?? liveLocation.origin;
  const configuredSiteUrl =
    input?.configuredSiteUrl ?? process.env.REACT_APP_PUBLIC_SITE_URL;

  const resolvedOrigin = resolvePasswordResetOrigin({
    hostname,
    origin,
    configuredSiteUrl,
  });

  return `${resolvedOrigin}${PASSWORD_RESET_PATH}`;
}
