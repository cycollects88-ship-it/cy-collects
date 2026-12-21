import React, { useCallback, useEffect } from "react";
import { CheckDraw } from "./CheckDraw";
import { LabelStack } from "./LabelStack";
import type { LabelStackItem } from "./LabelStack";
import { MOTION_TIMING_MS } from "./motionTokens";
import { useLatest } from "./motionUtils";
import { Spinner } from "./Spinner";
import { useDelayedFlag } from "./useDelayedFlag";

/** The three visual states of a ButtonMorph. */
export type ButtonMorphState = "idle" | "busy" | "success";

/** Props for ButtonMorph. */
export type ButtonMorphProps = {
  /** Current state; the parent owns it (idle -> busy -> success -> idle). */
  state: ButtonMorphState;
  /** Label while idle. */
  idleLabel: string;
  /** Label while busy. Defaults to idleLabel. */
  busyLabel?: string;
  /** Label on success. Defaults to "Done". */
  successLabel?: string;
  /** Click handler; ignored unless state is "idle". */
  onClick: () => void;
  /** Called about 1.2s after state becomes "success" so the parent can reset to idle. */
  onSettled?: () => void;
  /** Override the success settle delay in ms. Default 1200. */
  settleMs?: number;
  /** Disables the button (only meaningful while idle). */
  disabled?: boolean;
  /** Visual classes (background, text, padding, radius). Structural classes are added for you. */
  className?: string;
  /** Button type. Default "button". */
  type?: "button" | "submit" | "reset";
};

/**
 * Button that morphs idle -> busy -> success without ever changing width.
 * All three labels are stacked in one grid cell so the button is as wide as the
 * widest label. The inline spinner shows only after ~300ms of busy. Success
 * draws a check and calls onSettled after ~1.2s. Clicks are ignored unless idle
 * (aria-disabled, so focus is not lost mid-action). Includes `cy-press`.
 * Reduced motion: labels swap instantly and the check is static (no morph).
 */
export function ButtonMorph({
  state,
  idleLabel,
  busyLabel,
  successLabel = "Done",
  onClick,
  onSettled,
  settleMs = MOTION_TIMING_MS.buttonSuccessSettle,
  disabled = false,
  className = "",
  type = "button",
}: ButtonMorphProps): React.ReactElement {
  // Spinner appears only after the busy state has lasted ~300ms.
  const showSpinner = useDelayedFlag(state === "busy", MOTION_TIMING_MS.buttonSpinnerDelay);
  const onSettledRef = useLatest(onSettled);

  // Success auto-settle: tell the parent to go back to idle.
  useEffect(() => {
    if (state !== "success") {
      return undefined;
    }
    const timer = setTimeout(() => {
      onSettledRef.current?.();
    }, settleMs);
    return () => clearTimeout(timer);
  }, [state, settleMs, onSettledRef]);

  /** Only idle, enabled buttons run the click handler. */
  const handleClick = useCallback(() => {
    if (state !== "idle" || disabled) {
      return;
    }
    onClick();
  }, [state, disabled, onClick]);

  const blocked = state !== "idle" || disabled;

  // Every label is rendered (hidden when inactive) to lock the width.
  const items: LabelStackItem[] = [
    { key: "idle", node: idleLabel },
    {
      key: "busy",
      node: (
        <>
          <Spinner visible={showSpinner} />
          {busyLabel ?? idleLabel}
        </>
      ),
    },
    {
      key: "success",
      node: (
        <>
          <CheckDraw size={18} strokeWidth={3} play={state === "success"} />
          {successLabel}
        </>
      ),
    },
  ];

  return (
    <button
      type={type}
      onClick={handleClick}
      aria-busy={state === "busy"}
      aria-disabled={blocked}
      disabled={disabled && state === "idle"}
      className={`cy-press inline-flex min-h-touch min-w-touch items-center justify-center ${
        blocked ? "cursor-not-allowed" : ""
      } ${className}`}
    >
      <LabelStack items={items} activeKey={state} />
    </button>
  );
}

export default ButtonMorph;
