import type { Transition } from "framer-motion";
import { CY_BRAND } from "../../tracking/brand";
import { hexToRgba } from "./motionUtils";

/**
 * Moment weight tiers (UX emotion doc section 3.1).
 * T0 silent, T1 micro-ack, T2 milestone, T3 peak. A screen gets at most one T3
 * and never stacks T3 with a looping idle cue.
 */
export const MOTION_TIERS = {
  T0: "T0",
  T1: "T1",
  T2: "T2",
  T3: "T3",
} as const;

/** Union of the tier names. */
export type MotionTier = (typeof MOTION_TIERS)[keyof typeof MOTION_TIERS];

/** Min and max duration budget in milliseconds for one tier. */
export type MotionTierBudget = {
  readonly min: number;
  readonly max: number;
};

/** Duration budget per tier in milliseconds. */
export const MOTION_TIER_BUDGET_MS: Readonly<Record<MotionTier, MotionTierBudget>> = {
  T0: { min: 0, max: 0 },
  T1: { min: 100, max: 300 },
  T2: { min: 400, max: 800 },
  T3: { min: 800, max: 1600 },
};

/** Named durations in milliseconds. Change numbers here, not the idea. */
export const MOTION_DURATION_MS = {
  /** Press response on touch-down. */
  press: 80,
  /** Default micro enter (fade-up, count tick, toast). */
  micro: 200,
  /** Check draw stroke. */
  checkDraw: 300,
  /** Typical milestone beat. */
  milestone: 600,
  /** Longest allowed peak (T3), once, skippable. */
  peak: 1600,
  /** Arrival highlight wash fade. */
  arrival: 1200,
  /** Foil sheen single pass. */
  foil: 700,
  /** Sparkle burst. */
  sparkle: 600,
} as const;

/** Named timing thresholds in milliseconds (delays and holds). */
export const MOTION_TIMING_MS = {
  /** Busy button shows its spinner only after this delay. */
  buttonSpinnerDelay: 300,
  /** Lists and pages show spinners only after this delay (skeleton first). */
  spinnerDelay: 400,
  /** Success state shown before a ButtonMorph settles back to idle. */
  buttonSuccessSettle: 1200,
  /** Undo window length (deferred commit). */
  undoWindow: 5000,
  /** Hold-to-confirm duration under the thumb. */
  holdToConfirm: 600,
  /** Stagger between FadeUp children. */
  stagger: 45,
} as const;

/** Looping live cues (BreathingRing, ScanSweep) stop after this many cycles. */
export const MOTION_LOOP_MAX_CYCLES = 10;

/** Press scale used by cy-press and Pressable. Keep in sync with index.css. */
export const MOTION_PRESS_SCALE = 0.97;

/** One easing family: ease-out used for enters (about 200ms). */
export const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** Standard micro enter transition (fade-up, toast, ribbon). */
export const TRANSITION_ENTER: Transition = {
  duration: MOTION_DURATION_MS.micro / 1000,
  ease: EASE_OUT,
};

/** Light spring for progress and pops only. */
export const TRANSITION_SPRING: Transition = {
  type: "spring",
  stiffness: 260,
  damping: 28,
  mass: 0.9,
};

/** Zero-duration transition used by reduced-motion twins. */
export const TRANSITION_INSTANT: Transition = { duration: 0 };

/**
 * Picks a transition, swapping in an instant one when motion is reduced.
 *
 * @param reduced - True when the user prefers reduced motion.
 * @param transition - The transition to use otherwise.
 * @returns The transition to hand to framer-motion.
 */
export function pickTransition(reduced: boolean, transition: Transition): Transition {
  return reduced ? TRANSITION_INSTANT : transition;
}

/** Brand accent values derived from CY_BRAND (purple only, no second accent). */
export const MOTION_BRAND = {
  /** Main accent. */
  accent: CY_BRAND.brand,
  /** Soft accent for secondary dots and lines. */
  soft: CY_BRAND.brandSoft,
  /** Deep accent for strokes on light backgrounds. */
  deep: CY_BRAND.brandDeep,
  /** Dark ink used by the undo ribbon background. */
  ink: CY_BRAND.ink,
  /** Soft purple wash used by the arrival highlight and success washes. */
  wash: hexToRgba(CY_BRAND.brand, 0.18),
} as const;

/** Stacking order for fixed kit layers. Toast is always on top. */
export const MOTION_Z_INDEX = {
  stickyBar: 1000,
  undoRibbon: 1100,
  toast: 9999,
} as const;
