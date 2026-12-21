/**
 * Public order code generation for /o/{code}.
 * Format: incremental YYYYMM + 4-digit sequence (e.g. 2026120001, 2026120002).
 * Scanner tokens remain cryptographically random.
 */

import { parseYearMonth } from "./batchCode";

const ORDER_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Builds the 6-digit YYYYMM prefix for incremental order codes.
 * Example: "2026-12" → "202612"
 */
export function buildOrderCodePrefix(yearMonth: string): string {
  const { year, month } = parseYearMonth(yearMonth);
  return `${year}${String(month).padStart(2, "0")}`;
}

/**
 * Formats an incremental order code for a month and positive sequence number.
 * Example: formatIncrementalOrderCode("2026-12", 1) → "2026120001"
 */
export function formatIncrementalOrderCode(
  yearMonth: string,
  sequence: number
): string {
  if (!Number.isInteger(sequence) || sequence < 1) {
    throw new Error("Order code sequence must be a positive integer.");
  }
  const prefix = buildOrderCodePrefix(yearMonth);
  return `${prefix}${String(sequence).padStart(4, "0")}`;
}

/**
 * Computes the next incremental order code for `yearMonth` given existing codes
 * from that month (e.g. ["2026120001", "2026120002"] → "2026120003").
 */
export function computeNextIncrementalOrderCode(
  yearMonth: string,
  existingCodes: ReadonlyArray<string>
): string {
  const prefix = buildOrderCodePrefix(yearMonth);
  const pattern = new RegExp(`^${prefix}(\\d+)$`);
  let maxSequence = 0;

  for (const rawCode of existingCodes) {
    const match = pattern.exec(rawCode.trim());
    if (match && match[1] !== undefined) {
      const parsed = Number.parseInt(match[1], 10);
      if (Number.isFinite(parsed) && parsed > maxSequence) {
        maxSequence = parsed;
      }
    }
  }

  return formatIncrementalOrderCode(yearMonth, maxSequence + 1);
}

/**
 * Fills a Uint8Array with cryptographically strong random values when available.
 * @throws Error when no secure random source exists (required for scanner tokens)
 */
function fillSecureRandomBytes(bytes: Uint8Array): void {
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
    return;
  }
  throw new Error("Secure random source (crypto.getRandomValues) is unavailable.");
}

/**
 * Generates a short opaque public order code (default 6 chars).
 * Avoids ambiguous I/O/0/1 characters for verbal / sticker readability.
 */
export function generateOrderCode(length = 6): string {
  if (length < 4 || length > 32) {
    throw new Error("Order code length must be between 4 and 32.");
  }

  const chars: string[] = [];
  const alphabetLength = ORDER_CODE_ALPHABET.length;
  const bytes = new Uint8Array(length);
  fillSecureRandomBytes(bytes);

  for (let i = 0; i < length; i += 1) {
    const byte = bytes[i];
    if (byte === undefined) {
      throw new Error("Failed to generate secure random bytes for order code.");
    }
    const index = byte % alphabetLength;
    const char = ORDER_CODE_ALPHABET[index];
    if (char === undefined) {
      throw new Error("Order code alphabet index out of range.");
    }
    chars.push(char);
  }
  return chars.join("");
}

/**
 * Encodes raw bytes as URL-safe base64 without padding.
 */
function toUrlSafeBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    const value = bytes[i];
    if (value === undefined) {
      throw new Error("Incomplete byte array while encoding scanner token.");
    }
    binary = `${binary}${String.fromCharCode(value)}`;
  }

  if (typeof btoa !== "function") {
    throw new Error("btoa is unavailable; cannot encode scanner token.");
  }

  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

/**
 * Generates an unguessable scanner token for /batch/{token}.
 */
export function generateScannerToken(byteLength = 24): string {
  if (byteLength < 16) {
    throw new Error("Scanner token must use at least 16 random bytes.");
  }
  const bytes = new Uint8Array(byteLength);
  fillSecureRandomBytes(bytes);
  return toUrlSafeBase64(bytes);
}
