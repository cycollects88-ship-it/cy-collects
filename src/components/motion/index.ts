/**
 * CY Collects "alive kit" barrel (AGENT-UX-01).
 * Import everything from "../components/motion" (adjust the relative path).
 * API reference: doc/handoffs/UX-01.md
 */

export * from "./motionTokens";
export { clamp01, hexToRgba, useLatest } from "./motionUtils";
export { useMotionPreference } from "./useMotionPreference";
export type { MotionPreference } from "./useMotionPreference";
export { vibrate } from "./haptics";
export type { VibratePattern } from "./haptics";
export { useDelayedFlag } from "./useDelayedFlag";
export { useOneShot } from "./useOneShot";
export type { OneShotState, OneShotTrigger } from "./useOneShot";

export { Pressable } from "./Pressable";
export type { PressableProps } from "./Pressable";
export { Spinner } from "./Spinner";
export type { SpinnerProps } from "./Spinner";
export { LabelStack } from "./LabelStack";
export type { LabelStackItem, LabelStackProps } from "./LabelStack";
export { ButtonMorph } from "./ButtonMorph";
export type { ButtonMorphProps, ButtonMorphState } from "./ButtonMorph";
export { CheckDraw } from "./CheckDraw";
export type { CheckDrawProps } from "./CheckDraw";
export { CountTick, formatTickValue } from "./CountTick";
export type { CountTickFormatter, CountTickProps } from "./CountTick";
export { ArrivalHighlight, ArrivalWash, useArrivalHighlight } from "./ArrivalHighlight";
export type {
  ArrivalChangeKey,
  ArrivalHighlightProps,
  ArrivalHighlightState,
  ArrivalWashProps,
  UseArrivalHighlightOptions,
} from "./ArrivalHighlight";
export { Skeleton, SkeletonCard, SkeletonRow, SkeletonText } from "./Skeleton";
export type { SkeletonProps, SkeletonTextProps } from "./Skeleton";
export { ProgressBar } from "./ProgressBar";
export type { ProgressBarProps } from "./ProgressBar";
export { ProgressRing } from "./ProgressRing";
export type { ProgressRingProps } from "./ProgressRing";
export { UndoRibbon } from "./UndoRibbon";
export type { UndoRibbonProps } from "./UndoRibbon";
export { useUndoWindow } from "./useUndoWindow";
export type {
  UndoCommit,
  UndoRevert,
  UndoRibbonBinding,
  UseUndoWindowOptions,
  UseUndoWindowResult,
} from "./useUndoWindow";
export { HoldToConfirm } from "./HoldToConfirm";
export type { HoldToConfirmProps } from "./HoldToConfirm";
export { FoilSheen } from "./FoilSheen";
export type { FoilSheenProps } from "./FoilSheen";
export { BreathingRing } from "./BreathingRing";
export type { BreathingRingProps } from "./BreathingRing";
export { ScanSweep } from "./ScanSweep";
export type { ScanSweepProps } from "./ScanSweep";
export { SparkleBurst } from "./SparkleBurst";
export type { SparkleBurstProps } from "./SparkleBurst";
export { FadeUp, Stagger } from "./FadeUp";
export type { FadeUpProps, StaggerProps } from "./FadeUp";
export { StickyActionBar } from "./StickyActionBar";
export type { StickyActionBarProps } from "./StickyActionBar";
