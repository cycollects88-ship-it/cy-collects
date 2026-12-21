import React, { useEffect, useState } from "react";
import {
  buildStickerIdentity,
  type StickerIdentity,
} from "../../ops/sticker";
import { buildQrDataUrl } from "../../ops/qrDataUrl";
import { Skeleton, useLatest } from "../../components/motion";

/** QR render size in px (quiet zone included via qrcode margin). */
const STICKER_QR_PX = 176;

export interface OrderStickerProps {
  orderCode: string;
  monthlyBatchCode: string;
  /** Stable key for sheet-ready progress (typically the order id). */
  reportId: string;
  /** Extra class for print sheet grid cells */
  className?: string;
  /**
   * Called once per sticker when the QR is ready (`true`) or the build failed
   * (`false`). `reportId` lets the parent dedupe under Strict Mode remounts.
   */
  onBuilt?: (reportId: string, ok: boolean) => void;
}

function buildWrapperClass(
  className: string | undefined,
  extra?: string,
): string {
  return ["order-sticker", extra, className ?? ""]
    .filter((part) => part !== undefined && part.length > 0)
    .join(" ");
}

/** Approved CY Collects wordmark pill for bag stickers. */
function StickerBrand(): React.ReactElement {
  const logoSrc = `${process.env.PUBLIC_URL || ""}/cy-collects-logo-indigo.png`;
  return (
    <div className="order-sticker__brand" aria-label="CY Collects">
      <img
        src={logoSrc}
        alt="CY Collects"
        className="order-sticker__brand-img"
        draggable={false}
      />
    </div>
  );
}

/** Skeleton body matching finished sticker proportions. */
const StickerSkeletonBody: React.FC = () => (
  <>
    <div className="order-sticker__main">
      <div className="order-sticker__brand" aria-hidden="true">
        <Skeleton className="h-5 w-[5.5rem] rounded-sm bg-black/10" />
      </div>
      <div className="order-sticker__identity" aria-busy="true">
        <Skeleton className="!h-7 w-[90%] max-w-[9rem] rounded" />
        <Skeleton className="mt-1.5 !h-4 w-16 rounded-full" />
      </div>
    </div>
    <div className="order-sticker__qr-wrap" aria-hidden="true">
      <Skeleton className="aspect-square h-full min-h-[72px] w-full rounded-sm" />
    </div>
    <span className="sr-only">Preparing sticker</span>
  </>
);

/**
 * Sticker-shaped loading tile for the print page while orders are still loading.
 * Never printed (the page hides it with the no-print class).
 */
export const OrderStickerSkeleton: React.FC<{ className?: string }> = ({
  className,
}) => (
  <div className={buildWrapperClass(className)}>
    <StickerSkeletonBody />
  </div>
);

/**
 * Compact bag sticker (proposal 4): stacked brand → order ID → batch on the left,
 * high-contrast QR with quiet zone on the right.
 */
const OrderSticker: React.FC<OrderStickerProps> = ({
  orderCode,
  monthlyBatchCode,
  reportId,
  className,
  onBuilt,
}) => {
  const [identity, setIdentity] = useState<StickerIdentity | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const onBuiltRef = useLatest(onBuilt);

  useEffect(() => {
    let cancelled = false;
    let reported = false;

    const reportBuilt = (ok: boolean): void => {
      if (cancelled || reported) {
        return;
      }
      reported = true;
      onBuiltRef.current?.(reportId, ok);
    };

    const run = async () => {
      try {
        const built = buildStickerIdentity({ orderCode, monthlyBatchCode });
        if (cancelled) {
          return;
        }
        setIdentity(built);
        const qr = await buildQrDataUrl(built.trackingUrl, STICKER_QR_PX);
        if (cancelled) {
          return;
        }
        setQrDataUrl(qr);
        setErrorMessage(null);
        reportBuilt(true);
      } catch (err) {
        if (cancelled) {
          return;
        }
        console.error("Sticker build failed:", err);
        setErrorMessage("Couldn't build this sticker.");
        reportBuilt(false);
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [orderCode, monthlyBatchCode, reportId, onBuiltRef]);

  const wrapperClass = buildWrapperClass(className);

  if (errorMessage !== null) {
    return (
      <div className={wrapperClass}>
        <StickerBrand />
        <p className="order-sticker__error">{errorMessage}</p>
      </div>
    );
  }

  if (identity === null || qrDataUrl === null) {
    return (
      <div className={wrapperClass}>
        <StickerSkeletonBody />
      </div>
    );
  }

  return (
    <div className={wrapperClass} data-order-code={identity.orderCode}>
      <div className="order-sticker__main">
        <StickerBrand />
        <div className="order-sticker__identity">
          <p className="order-sticker__code">{identity.orderCode}</p>
          <p className="order-sticker__batch">
            <span className="order-sticker__batch-pill">
              {identity.monthlyBatchCode}
            </span>
          </p>
        </div>
      </div>
      <div className="order-sticker__qr-wrap">
        <img
          src={qrDataUrl}
          alt=""
          width={STICKER_QR_PX}
          height={STICKER_QR_PX}
          className="order-sticker__qr"
        />
      </div>
    </div>
  );
};

export default OrderSticker;