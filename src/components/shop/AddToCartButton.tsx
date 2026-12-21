import React, { useCallback, useEffect, useRef, useState } from "react";
import { ButtonMorph } from "../motion";
import type { ButtonMorphState } from "../motion";

/** Props for AddToCartButton. */
export type AddToCartButtonProps = {
  /** Label while idle, for example "Add to Cart". */
  idleLabel: string;
  /** Label while the write is in flight. Defaults to "Adding". */
  busyLabel?: string;
  /** Label after success. Defaults to "Added". */
  successLabel?: string;
  /**
   * Runs the add. Resolve true when the item was added, false when it failed.
   * The caller owns the failure message (inline note or the fixed Toast).
   */
  onAdd: () => Promise<boolean>;
  /** Called once the success state has settled back to idle (about 1.2s). */
  onSettled?: () => void;
  /** Override the success settle delay in ms. */
  settleMs?: number;
  /** Visual classes (background, text color, radius, padding). */
  className?: string;
};

/**
 * Add to cart button that owns its own morph state: idle, then busy (the spinner
 * only appears after 300ms), then a drawn check and "Added", then back to idle.
 * Width never changes because ButtonMorph locks it to the widest label.
 * On failure it returns straight to idle so the caller can explain what went
 * wrong. Reduced motion is handled inside ButtonMorph (labels swap instantly).
 */
export function AddToCartButton({
  idleLabel,
  busyLabel = "Adding",
  successLabel = "Added",
  onAdd,
  onSettled,
  settleMs,
  className = "",
}: AddToCartButtonProps): React.ReactElement {
  const [state, setState] = useState<ButtonMorphState>("idle");
  // Guards against setting state after the button unmounted (for example a closed modal).
  const mountedRef = useRef<boolean>(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  /** Runs the add and maps the outcome onto the morph state. */
  const handleClick = useCallback(async (): Promise<void> => {
    setState("busy");
    let added = false;
    try {
      added = await onAdd();
    } catch (error) {
      // A thrown error is treated like a failed add; the caller already logged context.
      console.error("Add to cart failed:", error);
      added = false;
    }
    if (!mountedRef.current) {
      return;
    }
    setState(added ? "success" : "idle");
  }, [onAdd]);

  return (
    <ButtonMorph
      state={state}
      idleLabel={idleLabel}
      busyLabel={busyLabel}
      successLabel={successLabel}
      onClick={() => {
        void handleClick();
      }}
      onSettled={() => {
        if (!mountedRef.current) {
          return;
        }
        setState("idle");
        onSettled?.();
      }}
      settleMs={settleMs}
      className={className}
    />
  );
}

export default AddToCartButton;
