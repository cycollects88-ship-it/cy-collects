/** A vibration pattern: one duration or an on/off sequence in milliseconds. */
export type VibratePattern = number | number[];

/**
 * Tiny haptic helper. Does nothing when the Vibration API is missing
 * (iOS Safari has none) or when the call throws.
 *
 * @param pattern - Duration in ms, or an on/off pattern array.
 * @returns True when a vibration was requested, false when it was skipped.
 */
export function vibrate(pattern: VibratePattern): boolean {
  // Server rendering or very old browsers: no navigator at all.
  if (typeof navigator === "undefined") {
    return false;
  }
  // iOS Safari and some desktop browsers do not implement vibrate.
  if (typeof navigator.vibrate !== "function") {
    return false;
  }
  try {
    return navigator.vibrate(pattern);
  } catch (error) {
    // Permission policies can throw; haptics are a bonus, never an error.
    return false;
  }
}
