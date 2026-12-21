/**
 * Large QR for Ready pickup. Encodes the absolute tracking URL.
 * Reuses AGENT-03 buildQrDataUrl helper (same qrcode dependency).
 *
 * AGENT-UX-04: the box is reserved while the code is generated (skeleton, not a
 * spinner) and the image never overflows a 320px card (max-w-full, h-auto).
 */

import React, { useEffect, useState } from "react";
import { Skeleton } from "../components/motion";
import { buildQrDataUrl } from "../ops/qrDataUrl";

export interface TrackingQrCodeProps {
  /** Absolute https://www.cycollects.com/o/{code} URL */
  trackingUrl: string;
  /** Accessible label for the QR image */
  orderCode: string;
  /** Pixel size of the generated square */
  size?: number;
}

/**
 * Renders a client-side QR data URL for the tracking page Ready state.
 */
export function TrackingQrCode(props: TrackingQrCodeProps): React.ReactElement {
  const { trackingUrl, orderCode, size = 280 } = props;
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function generate(): Promise<void> {
      try {
        const url = await buildQrDataUrl(trackingUrl, size);
        if (!cancelled) {
          setDataUrl(url);
          setErrorMessage(null);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          const message =
            err instanceof Error ? err.message : "Could not generate QR code.";
          setErrorMessage(message);
          setDataUrl(null);
        }
      }
    }

    void generate();

    return () => {
      cancelled = true;
    };
  }, [trackingUrl, size]);

  if (errorMessage !== null) {
    return (
      <div
        className="rounded-xl border border-red-200 bg-red-50 px-4 py-6 text-center text-sm text-red-700"
        role="alert"
      >
        QR unavailable. Show this URL at the counter:{" "}
        <span className="break-all font-mono">{trackingUrl}</span>
      </div>
    );
  }

  if (dataUrl === null) {
    return (
      <div
        className="mx-auto max-w-full"
        style={{ width: size, aspectRatio: "1 / 1" }}
        aria-busy="true"
        aria-label="Generating QR code"
      >
        <Skeleton className="h-full w-full rounded-xl" />
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      alt={["QR code for order ", orderCode].join("")}
      width={size}
      height={size}
      className="mx-auto h-auto max-w-full rounded-xl bg-white shadow-sm"
    />
  );
}
