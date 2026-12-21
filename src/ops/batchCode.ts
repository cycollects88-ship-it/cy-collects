/**
 * Monthly batch identifier helpers.
 * Format locked: {MON}{YY}{STORECODE} e.g. DEC26GAL
 */

const MONTH_ABBREVIATIONS = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
] as const;

export type MonthAbbreviation = (typeof MONTH_ABBREVIATIONS)[number];

/**
 * Parses a calendar sale-month key `YYYY-MM` into parts.
 * @throws Error when format is invalid
 */
export function parseYearMonth(yearMonth: string): { year: number; month: number } {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(yearMonth);
  if (!match) {
    throw new Error(
      [
        "Invalid year_month \"",
        yearMonth,
        "\". Expected YYYY-MM (calendar sale month).",
      ].join("")
    );
  }
  const yearPart = match[1];
  const monthPart = match[2];
  if (yearPart === undefined || monthPart === undefined) {
    throw new Error(
      ["Invalid year_month \"", yearMonth, "\". Expected YYYY-MM."].join("")
    );
  }
  return {
    year: Number.parseInt(yearPart, 10),
    month: Number.parseInt(monthPart, 10),
  };
}

/**
 * Builds the public monthly batch code from a sale calendar month and store code.
 * Example: buildMonthlyBatchCode("2026-12", "GAL") → "DEC26GAL"
 *
 * @param yearMonth - Sale calendar month as YYYY-MM (not a week key)
 * @param storeCode - Short store code e.g. GAL (uppercase alphanumerics)
 */
export function buildMonthlyBatchCode(yearMonth: string, storeCode: string): string {
  const trimmedCode = storeCode.trim().toUpperCase();
  if (!/^[A-Z0-9]{2,8}$/.test(trimmedCode)) {
    throw new Error(
      [
        "Invalid store_code \"",
        storeCode,
        "\". Expected 2–8 uppercase alphanumeric characters.",
      ].join("")
    );
  }

  const { year, month } = parseYearMonth(yearMonth);
  const mon = MONTH_ABBREVIATIONS[month - 1];
  if (mon === undefined) {
    throw new Error(
      ["Invalid month index for year_month \"", yearMonth, "\"."].join("")
    );
  }

  const yy = String(year % 100).padStart(2, "0");
  return `${mon}${yy}${trimmedCode}`;
}

/**
 * Formats a Date into the sale-month key YYYY-MM (UTC calendar components by default).
 * Prefer passing an explicit Date from the seller's sale context.
 *
 * @param date - Sale date
 * @param useUtc - When true (default), use UTC year/month for stable server keys
 */
export function toYearMonth(date: Date, useUtc = true): string {
  const year = useUtc ? date.getUTCFullYear() : date.getFullYear();
  const monthIndex = useUtc ? date.getUTCMonth() : date.getMonth();
  const month = String(monthIndex + 1).padStart(2, "0");
  return `${year}-${month}`;
}

/**
 * Returns the next calendar month key `YYYY-MM` after `yearMonth`.
 * Example: getNextYearMonth("2026-12") → "2027-01"
 */
export function getNextYearMonth(yearMonth: string): string {
  const { year, month } = parseYearMonth(yearMonth);
  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  return `${nextYear}-${String(nextMonth).padStart(2, "0")}`;
}

/**
 * Convenience: monthly batch code for a Date + store code.
 */
export function buildMonthlyBatchCodeFromDate(
  date: Date,
  storeCode: string,
  useUtc = true
): string {
  return buildMonthlyBatchCode(toYearMonth(date, useUtc), storeCode);
}
