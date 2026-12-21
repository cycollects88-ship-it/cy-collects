import React from "react";
import { ProgressBar } from "../motion";

/** Strength score from 0 (empty) to 4 (strong). */
export type PasswordStrengthScore = 0 | 1 | 2 | 3 | 4;

/**
 * Pure strength scoring. One point each for: at least 6 characters (the minimum the
 * app accepts), at least 10 characters, a mix of letters and digits, and a symbol or
 * a length of 14 or more. This is guidance only; it never blocks a valid password.
 *
 * @param password - The password to score.
 * @returns A score from 0 to 4.
 */
export function scorePassword(password: string): PasswordStrengthScore {
  if (password.length === 0) {
    return 0;
  }
  // Very short passwords stay at 1 even if they mix characters.
  if (password.length < 6) {
    return 1;
  }
  // The 6 character minimum is worth the first point.
  let points = 1;
  if (password.length >= 10) {
    points += 1;
  }
  if (/[a-z]/i.test(password) && /\d/.test(password)) {
    points += 1;
  }
  if (/[^a-z0-9]/i.test(password) || password.length >= 14) {
    points += 1;
  }
  // points is 1..4 here; map it to the score type explicitly.
  if (points >= 4) {
    return 4;
  }
  if (points === 3) {
    return 3;
  }
  if (points === 2) {
    return 2;
  }
  return 1;
}

/** Calm, encouraging labels per score. No red, no shaming. */
const STRENGTH_LABEL: Record<PasswordStrengthScore, string> = {
  0: "",
  1: "Keep going",
  2: "Getting there",
  3: "Good",
  4: "Strong",
};

/** Bar colours per score: soft purple first, deepening as it improves. */
const STRENGTH_BAR_CLASS: Record<PasswordStrengthScore, string> = {
  0: "bg-cy-soft",
  1: "bg-cy-soft",
  2: "bg-cy-soft",
  3: "bg-cy-brand",
  4: "bg-cy-deep",
};

/** Props for PasswordStrengthMeter. */
export type PasswordStrengthMeterProps = {
  /** The password being typed. */
  password: string;
};

/**
 * Strength meter: a bar that fills progressively with a short spring (the kit
 * ProgressBar), in calm purple tones, plus a one-word label. Reserves its height so
 * typing never makes the form jump.
 */
export function PasswordStrengthMeter({ password }: PasswordStrengthMeterProps): React.ReactElement {
  const score = scorePassword(password);
  const label = STRENGTH_LABEL[score];
  return (
    <div className="mt-2">
      <ProgressBar
        value={score / 4}
        label="Password strength"
        valueText={label.length > 0 ? label : "Not started"}
        barClassName={STRENGTH_BAR_CLASS[score]}
      />
      {/* Fixed-height line so the label appearing does not shift the layout. */}
      <p className="mt-1 h-5 text-sm text-cy-muted" aria-live="polite">
        {label}
      </p>
    </div>
  );
}

export default PasswordStrengthMeter;
