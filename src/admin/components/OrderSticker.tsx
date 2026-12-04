import React, { useEffect, useState } from "react";
import {
  buildStickerIdentity,
  type StickerIdentity,
} from "../../ops/sticker";
import { buildQrDataUrl } from "../../ops/qrDataUrl";

export interface OrderStickerProps {
  orderCode: string;
  monthlyBatchCode: string;
  /** Extra class for print sheet grid cells */
  className?: string;
}

/**
 * Thermal-friendly sticker: brand + large order ID + monthly batch id + QR.
 * Omits customer name, line items, and store badge (Q6 locked).
 */
const OrderSticker: React.FC<OrderStickerProps> = ({
  orderCode,
  monthlyBatchCode,
  className,
}) => {
  const [identity, setIdentity] = useState<StickerIdentity | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      try {
        const built = buildStickerIdentity({ orderCode, monthlyBatchCode });
        if (cancelled) {
          return;
        }
        setIdentity(built);
        const qr = await buildQrDataUrl(built.trackingUrl, 180);
        if (cancelled) {
          return;
        }
        setQrDataUrl(qr);
        setErrorMessage(null);
      } catch (err) {
        if (cancelled) {
          return;
        }
        setErrorMessage(
          err instanceof Error ? err.message : "Failed to build sticker."
        );
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [orderCode, monthlyBatchCode]);

  const wrapperClass = [
    "order-sticker",
    "border",
    "border-black",
    "bg-white",
    "text-black",
    "p-3",
    "flex",
    "flex-col",
    "items-stretch",
    "gap-2",
    "break-inside-avoid",
    className ?? "",
  ]
    .filter((part) => part.length > 0)
    .join(" ");

  if (errorMessage !== null) {
    return (
      <div className={wrapperClass}>
        <p className="text-xs text-red-700">{errorMessage}</p>
      </div>
    );
  }

  if (identity === null || qrDataUrl === null) {
    return (
      <div className={wrapperClass}>
        <p className="text-xs text-gray-500">Preparing sticker…</p>
      </div>
    );
  }

  return (
    <div className={wrapperClass} data-order-code={identity.orderCode}>
      <p
        className="text-sm font-semibold tracking-wide"
        style={{ fontFamily: "\"Outfit\", system-ui, sans-serif", color: "#7D78A3" }}
      >
        {identity.brandName}
      </p>
      <p
        className="font-mono font-bold leading-none break-all"
        style={{
          fontFamily: "\"Syne\", \"Outfit\", system-ui, sans-serif",
          fontSize: "1.75rem",
          letterSpacing: "0.02em",
        }}
      >
        {identity.orderCode}
      </p>
      <p className="font-mono text-base font-semibold">
        {identity.monthlyBatchCode}
      </p>
      <div className="flex justify-center pt-1">
        <img
          src={qrDataUrl}
          alt=""
          width={180}
          height={180}
          className="w-[180px] h-[180px]"
        />
      </div>
    </div>
  );
};

export default OrderSticker;
