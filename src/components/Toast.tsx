import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import type { PanInfo } from "framer-motion";
import { CheckDraw } from "./motion/CheckDraw";
import { MOTION_Z_INDEX, TRANSITION_ENTER, pickTransition } from "./motion/motionTokens";
import { useLatest } from "./motion/motionUtils";
import { useMotionPreference } from "./motion/useMotionPreference";

/** Visual and semantic kinds of toast. */
type ToastType = "success" | "error" | "info";

interface ToastProps {
  message: string;
  type?: ToastType;
  onClose: () => void;
  /** Milliseconds before auto-dismiss. Defaults to 3000 (6000 for errors). */
  duration?: number;
}

/** Default auto-dismiss time for success and info toasts. */
const DEFAULT_DURATION_MS = 3000;
/** Errors stay longer so people can read them. */
const ERROR_DURATION_MS = 6000;
/** Drag distance (px) past which a downward swipe dismisses. */
const SWIPE_DISMISS_OFFSET_PX = 40;
/** Downward velocity (px/s) past which a flick dismisses. */
const SWIPE_DISMISS_VELOCITY = 500;

/** Background color per toast type. */
const BACKGROUND_BY_TYPE: Record<ToastType, string> = {
  success: "bg-green-500",
  error: "bg-red-500",
  info: "bg-blue-500",
};

/** Plain stroke icons for the non-success types. */
const ERROR_ICON = (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
);
const INFO_ICON = (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
    />
  </svg>
);

/**
 * Toast Notification Component (backup feedback channel; inline feedback first).
 *
 * - Owns an internal `open` flag. When time runs out, the close button is
 *   pressed, or the user swipes down, `open` becomes false and the exit
 *   animation plays; `onClose` is called from AnimatePresence's
 *   onExitComplete, so the parent unmounts it only AFTER the exit finished.
 * - Sits bottom-center above the thumb zone and safe area, never wider than
 *   the viewport, and swipes down to dismiss.
 * - Success uses the shared CheckDraw. Errors last 6s by default. The timer
 *   pauses while a pointer or finger is on the toast or it has focus.
 * - role="status" (polite) for success and info, role="alert" for errors.
 * - Reduced motion: opacity only, no slide, instant check.
 */
const Toast: React.FC<ToastProps> = ({ message, type = "success", onClose, duration }) => {
  const { reduced } = useMotionPreference();
  const [open, setOpen] = useState<boolean>(true);
  const [pointerOn, setPointerOn] = useState<boolean>(false);
  const [focusOn, setFocusOn] = useState<boolean>(false);
  const onCloseRef = useLatest(onClose);

  // Pick the effective duration: explicit prop wins, errors get longer.
  const effectiveDuration = duration ?? (type === "error" ? ERROR_DURATION_MS : DEFAULT_DURATION_MS);
  const paused = pointerOn || focusOn;
  const isFirstContent = useRef<boolean>(true);

  // A new message or type while one is showing re-opens and restarts the timer.
  useEffect(() => {
    if (isFirstContent.current) {
      isFirstContent.current = false;
      return;
    }
    setOpen(true);
  }, [message, type]);

  // Auto-dismiss timer; paused while the user is touching or focusing the toast.
  useEffect(() => {
    if (!open || paused) {
      return undefined;
    }
    const timer = setTimeout(() => {
      setOpen(false);
    }, effectiveDuration);
    return () => clearTimeout(timer);
  }, [open, paused, effectiveDuration, message, type]);

  /** Dismiss on a downward swipe or flick. */
  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo): void => {
    if (info.offset.y > SWIPE_DISMISS_OFFSET_PX || info.velocity.y > SWIPE_DISMISS_VELOCITY) {
      setOpen(false);
    }
  };

  /** Notify the parent only after the exit animation has finished. */
  const handleExitComplete = (): void => {
    onCloseRef.current?.();
  };

  // Server rendering guard: portals need a document.
  if (typeof document === "undefined") {
    return null;
  }

  const icon =
    type === "success" ? <CheckDraw size={24} strokeWidth={2.5} /> : type === "error" ? ERROR_ICON : INFO_ICON;
  // Errors interrupt (alert); everything else is polite.
  const roleProps =
    type === "error"
      ? ({ role: "alert" } as const)
      : ({ role: "status", "aria-live": "polite" } as const);

  return createPortal(
    <div
      className="pointer-events-none fixed inset-x-0 flex justify-center"
      style={{
        zIndex: MOTION_Z_INDEX.toast,
        bottom: "calc(env(safe-area-inset-bottom, 0px) + 1rem)",
      }}
    >
      <AnimatePresence onExitComplete={handleExitComplete}>
        {open ? (
          <motion.div
            key="toast"
            {...roleProps}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 24 }}
            transition={pickTransition(reduced, TRANSITION_ENTER)}
            // Swipe down to dismiss; no upward or sideways travel.
            drag={reduced ? false : "y"}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={handleDragEnd}
            onPointerEnter={() => setPointerOn(true)}
            onPointerLeave={() => setPointerOn(false)}
            onPointerCancel={() => setPointerOn(false)}
            onFocusCapture={() => setFocusOn(true)}
            onBlurCapture={() => setFocusOn(false)}
            className="pointer-events-auto max-w-[calc(100vw-2rem)]"
          >
            <div
              className={`${BACKGROUND_BY_TYPE[type]} text-white pl-4 pr-1 py-1 rounded-lg shadow-lg flex items-center gap-3 min-h-[44px]`}
            >
              <div className="flex-shrink-0">{icon}</div>
              <p className="min-w-0 flex-1 break-words py-2">{message}</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-11 w-11 flex-shrink-0 items-center justify-center hover:opacity-80 transition-opacity"
                aria-label="Close"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>,
    document.body
  );
};

export default Toast;
