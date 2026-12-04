/**
 * Camera QR scanner for store bag stickers (AGENT-06).
 * Uses BarcodeDetector when available (Chrome / Android); otherwise shows
 * a clear message and relies on manual code entry on the parent page.
 * Scan alone must not mutate order status — parent resolves membership.
 */

import React, { useEffect, useRef, useState } from "react";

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

export interface QrCameraScannerProps {
  /** Called once per distinct raw QR payload (parent dedupes / looks up). */
  onScan: (rawValue: string) => void;
  /** Pause detection while parent is resolving / confirming. */
  paused?: boolean;
}

type CameraState =
  | { kind: "starting" }
  | { kind: "live" }
  | { kind: "unsupported" }
  | { kind: "denied"; message: string }
  | { kind: "error"; message: string };

/**
 * Continuous rear-camera QR scan loop for monthly batch store helpers.
 */
export function QrCameraScanner(props: QrCameraScannerProps): React.ReactElement {
  const { onScan, paused = false } = props;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectorRef = useRef<BarcodeDetectorLike | null>(null);
  const lastValueRef = useRef<string>("");
  const lastEmitAtRef = useRef<number>(0);
  const onScanRef = useRef(onScan);
  const pausedRef = useRef(paused);
  const [cameraState, setCameraState] = useState<CameraState>({ kind: "starting" });

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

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
            message: "Camera preview is unavailable on this device.",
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
            message: "Camera permission denied. Enter the order code below instead.",
          });
          return;
        }
        const message =
          err instanceof Error ? err.message : "Could not open the camera.";
        setCameraState({ kind: "error", message });
      }
    };

    void start();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, []);

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-950">
      {(cameraState.kind === "starting" || cameraState.kind === "live") && (
        <div className="relative aspect-[3/4] w-full bg-black sm:aspect-video">
          <video
            ref={videoRef}
            className="h-full w-full object-cover"
            playsInline
            muted
            autoPlay
          />
          {cameraState.kind === "starting" && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-sm text-white">
              Starting camera…
            </div>
          )}
          {cameraState.kind === "live" && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 py-3 text-center text-xs text-white">
              Point at the bag sticker QR
            </div>
          )}
        </div>
      )}

      {cameraState.kind === "unsupported" && (
        <div className="px-4 py-6 text-center text-sm text-slate-200">
          Camera QR scan is not supported in this browser. Enter the order code
          from the sticker below.
        </div>
      )}

      {cameraState.kind === "denied" && (
        <div className="px-4 py-6 text-center text-sm text-amber-100">
          {cameraState.message}
        </div>
      )}

      {cameraState.kind === "error" && (
        <div className="px-4 py-6 text-center text-sm text-rose-100">
          {cameraState.message}
        </div>
      )}
    </div>
  );
}
