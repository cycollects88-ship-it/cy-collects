/**
 * Camera QR scanner for store bag stickers (AGENT-06, alive layer AGENT-UX-05).
 * Uses BarcodeDetector when available (Chrome / Android); otherwise shows a
 * loud fallback banner, collapses the viewfinder, and asks the parent to move
 * focus to manual code entry.
 * Scan alone must not mutate order status - parent resolves membership.
 *
 * Visual language (distinguishable without color):
 * - searching: white corner brackets + slow ScanSweep line (the one loop)
 * - reading:   brackets tighten slightly, sweep stops
 * - locked:    brackets snap in, check icon, brief green wash (success)
 * - fail:      amber brackets, one 8px nudge, warning icon (failure)
 */

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  EASE_OUT,
  MOTION_LOOP_MAX_CYCLES,
  ScanSweep,
  useLatest,
  useMotionPreference,
} from "../components/motion";

/** Minimal BarcodeDetector typings (not in all TS DOM libs). */
interface DetectedBarcodeLike {
  rawValue: string;
}

interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<DetectedBarcodeLike[]>;
}

interface BarcodeDetectorConstructor {
  new (options?: { formats?: string[] }): BarcodeDetectorLike;
}

declare global {
  interface Window {
    BarcodeDetector?: BarcodeDetectorConstructor;
  }
}

/** What the viewfinder reticle should show right now. */
export type ScannerSignalKind = "searching" | "reading" | "locked" | "fail";

/**
 * Reticle signal from the parent. `pulse` changes on every new outcome so a
 * repeated failure replays its single nudge.
 */
export interface ScannerSignal {
  kind: ScannerSignalKind;
  pulse: number;
}

/** Why the camera is not usable. */
export type CameraFallbackReason = "unsupported" | "denied" | "error";

/** Fallback description sent to the parent once when the camera cannot run. */
export interface CameraFallback {
  reason: CameraFallbackReason;
  title: string;
  message: string;
}

export interface QrCameraScannerProps {
  /** Called once per distinct raw QR payload (parent dedupes / looks up). */
  onScan: (rawValue: string) => void;
  /** Pause detection while parent is resolving / confirming. */
  paused?: boolean;
  /** Reticle state driven by the parent's scan result. Defaults to searching. */
  signal?: ScannerSignal;
  /** Fired when the camera cannot be used (denied, unsupported, error). */
  onFallback?: (fallback: CameraFallback) => void;
  /** Banner button: move focus to manual code entry. */
  onUseCodeEntry?: () => void;
}

type CameraState =
  | { kind: "starting" }
  | { kind: "live" }
  | { kind: "unsupported" }
  | { kind: "denied"; message: string }
  | { kind: "error"; message: string };

/** Default signal when the parent passes none. */
const DEFAULT_SIGNAL: ScannerSignal = { kind: "searching", pulse: 0 };

/** One ScanSweep pass (down or up). Two passes make the ~2s cycle. */
const SWEEP_PASS_MS = 1000;

/** Distance of the single failure nudge in pixels. */
const FAIL_NUDGE_PX = 8;

/** Caption shown over the viewfinder for each reticle state. */
const SIGNAL_CAPTIONS: Record<ScannerSignalKind, string> = {
  searching: "Point at the bag sticker QR",
  reading: "Reading code",
  locked: "Code locked",
  fail: "Not accepted - see message below",
};

/**
 * Builds the fallback payload for a non-live camera state, or null when the
 * camera is starting or live.
 */
function toFallback(state: CameraState): CameraFallback | null {
  switch (state.kind) {
    case "unsupported":
      return {
        reason: "unsupported",
        title: "Camera scan unavailable",
        message: "This browser cannot scan QR codes. Use code entry below.",
      };
    case "denied":
      return {
        reason: "denied",
        title: "Camera is blocked",
        message: state.message,
      };
    case "error":
      return {
        reason: "error",
        title: "Camera did not start",
        message: state.message,
      };
    default:
      return null;
  }
}

/**
 * Corner-bracket reticle drawn over the video.
 * Shape + motion carry the meaning; color only reinforces it.
 */
function ScannerReticle(props: {
  signal: ScannerSignal;
  reduced: boolean;
}): React.ReactElement {
  const { signal, reduced } = props;
  const { kind, pulse } = signal;

  // Bracket color per state (white searching/reading, green locked, amber fail).
  const bracketColor =
    kind === "locked"
      ? "border-emerald-400"
      : kind === "fail"
        ? "border-amber-400"
        : "border-white";

  // Frame scale: snap tight on lock, tighten slightly while reading.
  const targetScale = kind === "locked" ? 0.84 : kind === "reading" ? 0.94 : 1;

  // Remount on a new fail pulse so the single nudge replays.
  const frameKey = kind === "fail" ? `fail-${pulse}` : kind;

  const bracketBase = `absolute h-8 w-8 ${bracketColor}`;

  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <motion.div
        key={frameKey}
        className="relative aspect-square w-[62%]"
        initial={reduced ? false : { scale: 1, x: 0 }}
        animate={
          kind === "fail" && !reduced
            ? { scale: 1, x: [0, FAIL_NUDGE_PX, 0] }
            : { scale: reduced ? 1 : targetScale, x: 0 }
        }
        transition={
          kind === "locked"
            ? { type: "spring", stiffness: 520, damping: 28, mass: 0.7 }
            : { duration: 0.28, ease: EASE_OUT }
        }
      >
        <span className={`${bracketBase} left-0 top-0 rounded-tl-lg border-l-4 border-t-4`} />
        <span className={`${bracketBase} right-0 top-0 rounded-tr-lg border-r-4 border-t-4`} />
        <span className={`${bracketBase} bottom-0 left-0 rounded-bl-lg border-b-4 border-l-4`} />
        <span className={`${bracketBase} bottom-0 right-0 rounded-br-lg border-b-4 border-r-4`} />

        {/* Center icon: different SHAPE per outcome, so color is never the only cue. */}
        {kind === "locked" && (
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                focusable="false"
              >
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
          </span>
        )}
        {kind === "fail" && (
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-lg bg-amber-400 text-slate-950 shadow-lg">
              <svg
                width="30"
                height="30"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                focusable="false"
              >
                <path d="M12 3.5L2.8 19.5h18.4L12 3.5z" />
                <path d="M12 10v4.5" />
                <path d="M12 17.2v.1" />
              </svg>
            </span>
          </span>
        )}
      </motion.div>
    </div>
  );
}

/**
 * Continuous rear-camera QR scan loop for monthly batch store helpers.
 */
export function QrCameraScanner(props: QrCameraScannerProps): React.ReactElement {
  const {
    onScan,
    paused = false,
    signal = DEFAULT_SIGNAL,
    onFallback,
    onUseCodeEntry,
  } = props;
  const { reduced } = useMotionPreference();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectorRef = useRef<BarcodeDetectorLike | null>(null);
  const lastValueRef = useRef<string>("");
  const lastEmitAtRef = useRef<number>(0);
  const onScanRef = useRef(onScan);
  const pausedRef = useRef(paused);
  const onFallbackRef = useLatest(onFallback);
  const [cameraState, setCameraState] = useState<CameraState>({ kind: "starting" });

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  // Tell the parent once when the camera cannot be used so it can focus manual entry.
  useEffect(() => {
    const fallback = toFallback(cameraState);
    if (fallback !== null) {
      onFallbackRef.current?.(fallback);
    }
  }, [cameraState, onFallbackRef]);

  useEffect(() => {
    let cancelled = false;
    let rafId = 0;

    const stopStream = (): void => {
      if (streamRef.current !== null) {
        for (const track of streamRef.current.getTracks()) {
          track.stop();
        }
        streamRef.current = null;
      }
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const start = async (): Promise<void> => {
      if (typeof window === "undefined" || typeof navigator === "undefined") {
        setCameraState({ kind: "unsupported" });
        return;
      }

      if (typeof window.BarcodeDetector !== "function") {
        setCameraState({ kind: "unsupported" });
        return;
      }

      if (
        typeof navigator.mediaDevices === "undefined" ||
        typeof navigator.mediaDevices.getUserMedia !== "function"
      ) {
        setCameraState({ kind: "unsupported" });
        return;
      }

      try {
        detectorRef.current = new window.BarcodeDetector({
          formats: ["qr_code"],
        });
      } catch {
        setCameraState({ kind: "unsupported" });
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        });

        if (cancelled) {
          for (const track of stream.getTracks()) {
            track.stop();
          }
          return;
        }

        streamRef.current = stream;
        const video = videoRef.current;
        if (video === null) {
          setCameraState({
            kind: "error",
            message: "Camera preview is unavailable on this device. Use code entry below.",
          });
          return;
        }

        video.srcObject = stream;
        await video.play();
        setCameraState({ kind: "live" });

        const tick = async (): Promise<void> => {
          if (cancelled) {
            return;
          }

          const detector = detectorRef.current;
          const liveVideo = videoRef.current;
          if (
            detector !== null &&
            liveVideo !== null &&
            !pausedRef.current &&
            liveVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA
          ) {
            try {
              const codes = await detector.detect(liveVideo);
              const first = codes[0];
              if (first !== undefined && first.rawValue.trim().length > 0) {
                const value = first.rawValue.trim();
                const now = Date.now();
                // Dedupe rapid repeats of the same sticker.
                if (
                  value !== lastValueRef.current ||
                  now - lastEmitAtRef.current > 2500
                ) {
                  lastValueRef.current = value;
                  lastEmitAtRef.current = now;
                  onScanRef.current(value);
                }
              }
            } catch {
              // Transient detect errors are ignored; loop continues.
            }
          }

          rafId = window.requestAnimationFrame(() => {
            void tick();
          });
        };

        rafId = window.requestAnimationFrame(() => {
          void tick();
        });
      } catch (err: unknown) {
        if (cancelled) {
          return;
        }
        const name = err instanceof DOMException ? err.name : "";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          setCameraState({
            kind: "denied",
            message:
              "Camera permission was denied. Allow it in browser settings, or use code entry below.",
          });
          return;
        }
        // Raw browser error text is for the console only; the helper sees a human line.
        console.error("Store scanner camera error", err);
        setCameraState({
          kind: "error",
          message: "Could not open the camera. Use code entry below.",
        });
      }
    };

    void start();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, []);

  const viewfinderVisible = cameraState.kind === "starting" || cameraState.kind === "live";
  const fallback = toFallback(cameraState);
  // The sweep is the screen's one loop: only while truly searching, never under reduced motion.
  const showSweep =
    cameraState.kind === "live" && signal.kind === "searching" && !paused && !reduced;

  return (
    <div className="space-y-3">
      {/* Loud fallback banner: slides down so the mode change cannot be missed. */}
      <AnimatePresence>
        {fallback !== null && (
          <motion.div
            key="camera-fallback"
            role="alert"
            className="rounded-lg border-2 border-amber-500 bg-amber-300 px-4 py-4 text-slate-950 shadow-md"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: -24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reduced ? { duration: 0 } : { duration: 0.28, ease: EASE_OUT }}
          >
            <div className="flex items-start gap-3">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                focusable="false"
                className="mt-0.5 shrink-0"
              >
                <path d="M12 3.5L2.8 19.5h18.4L12 3.5z" />
                <path d="M12 10v4.5" />
                <path d="M12 17.2v.1" />
              </svg>
              <div className="min-w-0 flex-1">
                <p className="text-lg font-bold leading-tight">{fallback.title}</p>
                <p className="mt-1 text-base">{fallback.message}</p>
                {onUseCodeEntry !== undefined && (
                  <button
                    type="button"
                    onClick={onUseCodeEntry}
                    className="cy-press mt-3 min-h-touch rounded-md bg-slate-950 px-4 text-base font-semibold text-white"
                  >
                    Use code entry
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Viewfinder: collapses away when the camera cannot run. */}
      <AnimatePresence initial={false}>
        {viewfinderVisible && (
          <motion.div
            key="viewfinder"
            className="overflow-hidden rounded-lg border border-slate-200 bg-slate-950"
            initial={false}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={reduced ? { duration: 0 } : { duration: 0.24, ease: EASE_OUT }}
          >
            <div className="relative aspect-[3/4] w-full bg-black sm:aspect-video">
              <video
                ref={videoRef}
                className="h-full w-full object-cover"
                playsInline
                muted
                autoPlay
              />

              {/* The one loop: slow sweep, stops on detect, on touch, or after 10 cycles. */}
              {showSweep && (
                <ScanSweep
                  className="absolute inset-0"
                  cycles={MOTION_LOOP_MAX_CYCLES}
                  passMs={SWEEP_PASS_MS}
                />
              )}

              {cameraState.kind === "live" && (
                <ScannerReticle signal={signal} reduced={reduced} />
              )}

              {/* Brief green wash on lock (opacity only). */}
              {signal.kind === "locked" && (
                <motion.div
                  key={`wash-${signal.pulse}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-emerald-400"
                  initial={{ opacity: 0 }}
                  animate={reduced ? { opacity: 0.2 } : { opacity: [0, 0.35, 0.1] }}
                  transition={reduced ? { duration: 0 } : { duration: 0.4, ease: EASE_OUT }}
                />
              )}

              {cameraState.kind === "starting" && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-base text-white">
                  Starting camera...
                </div>
              )}
              {cameraState.kind === "live" && (
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-3 py-3 text-center text-sm font-medium text-white"
                  role="status"
                  aria-live="polite"
                >
                  {SIGNAL_CAPTIONS[signal.kind]}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
