/**
 * Large QR for Ready pickup — encodes absolute tracking URL.
 * Reuses AGENT-03 buildQrDataUrl helper (same qrcode dependency).
 */

import React, { useEffect, useState } from "react";
import { buildQrDataUrl } from "../ops/qrDataUrl";
import { CY_BRAND } from "./brand";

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
        className="mx-auto flex items-center justify-center rounded-xl bg-white"
        style={{ width: size, height: size }}
        aria-busy="true"
        aria-label="Generating QR code"
      >
        <div
          className="h-8 w-8 animate-spin rounded-full border-2 border-b-transparent"
          style={{ borderColor: CY_BRAND.brand, borderBottomColor: "transparent" }}
        />
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      alt={["QR code for order ", orderCode].join("")}
      width={size}
      height={size}
      className="mx-auto rounded-xl bg-white shadow-sm"
    />
  );
}
