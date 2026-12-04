/**
 * Malaysian phone helpers for seller create + WhatsApp deep links.
 * Guest→account match key is phone only (normalized).
 */

/**
 * Strips spaces, dashes, and parentheses from a phone string.
 */
export function stripPhoneFormatting(phone: string): string {
  return phone.replace(/[\s\-().]/g, "");
}

/**
 * Normalizes a Malaysian phone for storage / lookup.
 * Accepts local (01…) or +60 / 60 forms; stores as digits starting with 60 when possible.
 *
 * @returns Digits-only E.164-without-plus style (e.g. 60123456789), or null if invalid
 */
export function normalizeMalaysiaPhone(phone: string): string | null {
  const stripped = stripPhoneFormatting(phone.trim());
  if (stripped.length === 0) {
    return null;
  }

  let digits = stripped.startsWith("+") ? stripped.slice(1) : stripped;
  if (!/^\d+$/.test(digits)) {
    return null;
  }

  if (digits.startsWith("0") && digits.length >= 10 && digits.length <= 11) {
    digits = `60${digits.slice(1)}`;
  } else if (digits.startsWith("60") && digits.length >= 11 && digits.length <= 13) {
    // already country-coded
  } else if (digits.length >= 9 && digits.length <= 10 && !digits.startsWith("0")) {
    // bare mobile without leading 0 — treat as MY local without 0
    digits = `60${digits}`;
  } else {
    return null;
  }

  if (!/^60\d{9,11}$/.test(digits)) {
    return null;
  }

  return digits;
}

/**
 * Display-friendly MY phone (keeps stored normalized form readable).
 */
export function formatPhoneForDisplay(normalized: string): string {
  if (normalized.startsWith("60") && normalized.length >= 11) {
    const local = `0${normalized.slice(2)}`;
    if (local.length >= 10) {
      return [local.slice(0, 3), "-", local.slice(3)].join("");
    }
  }
  return normalized;
}
