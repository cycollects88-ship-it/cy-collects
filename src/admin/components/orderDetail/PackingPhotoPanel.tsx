import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckDraw,
  EASE_OUT,
  useMotionPreference,
} from "../../../components/motion";
import type { UsePackingPhotoUploadResult } from "./usePackingPhotoUpload";

/** How long the finished ring and check stay on the thumbnail. */
const DONE_OVERLAY_MS = 1100;

const RING_SIZE = 56;
const RING_STROKE = 4;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CENTER = RING_SIZE / 2;

interface UploadRingProps {
  /** False: indeterminate spinning arc. True: the ring closes into a full circle. */
  complete: boolean;
}

/**
 * Ring drawn over the thumbnail. There is no real upload progress to show,
 * so while uploading it is an indeterminate arc; on success it closes into a
 * full ring and a check draws inside it. Reduced motion: a static arc, then a
 * static full ring.
 */
const UploadRing: React.FC<UploadRingProps> = ({ complete }) => {
  const { reduced } = useMotionPreference();
  return (
    <span className="relative inline-flex h-14 w-14 items-center justify-center text-white">
      <span
        className={
          complete || reduced ? "inline-flex" : "inline-flex animate-spin"
        }
      >
        <svg
          width={RING_SIZE}
          height={RING_SIZE}
          viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
          aria-hidden="true"
        >
          <circle
            cx={RING_CENTER}
            cy={RING_CENTER}
            r={RING_RADIUS}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.35}
            strokeWidth={RING_STROKE}
          />
          <g transform={`rotate(-90 ${RING_CENTER} ${RING_CENTER})`}>
            <motion.circle
              cx={RING_CENTER}
              cy={RING_CENTER}
              r={RING_RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth={RING_STROKE}
              strokeLinecap="round"
              initial={{ pathLength: complete ? 1 : 0.28 }}
              animate={{ pathLength: complete ? 1 : 0.28 }}
              transition={{ duration: reduced ? 0 : 0.3, ease: EASE_OUT }}
            />
          </g>
        </svg>
      </span>
      {complete ? (
        <span className="absolute inset-0 flex items-center justify-center">
          <CheckDraw size={26} strokeWidth={3} colorClassName="text-white" />
        </span>
      ) : null}
    </span>
  );
};

export interface PackingPhotoPanelProps {
  /** Order code, used for the image description. */
  orderCode: string;
  /** The photo already saved on the order, if any. */
  savedPhotoUrl: string | null;
  /** State and actions from usePackingPhotoUpload. */
  photo: UsePackingPhotoUploadResult;
  /**
   * compact: fixed square thumb (default). wide: full-width proof for order detail.
   */
  layout?: "compact" | "wide";
}

/**
 * Packing photo card body: optimistic preview that settles in, a ring while it
 * uploads, a check plus "Customer can see this" on success, and a Retry overlay
 * on failure (the thumbnail and the File are never dropped). The empty state is
 * itself a tap target that opens the picker.
 */
const PackingPhotoPanel: React.FC<PackingPhotoPanelProps> = ({
  orderCode,
  savedPhotoUrl,
  photo,
  layout = "compact",
}) => {
  const wide = layout === "wide";
  const frameClass = wide
    ? "h-44 w-full sm:h-52"
    : "h-40 w-40 sm:h-48 sm:w-48";
  const { reduced } = useMotionPreference();
  const { file, previewUrl, state, errorMessage, attach, retry } = photo;
  const [showDone, setShowDone] = useState<boolean>(false);

  // The finished ring and check stay for about a second, then fade away.
  useEffect(() => {
    if (state !== "done") {
      setShowDone(false);
      return undefined;
    }
    setShowDone(true);
    const timer = window.setTimeout(() => {
      setShowDone(false);
    }, DONE_OVERLAY_MS);
    return () => window.clearTimeout(timer);
  }, [state]);

  // While a picked file exists it wins over the saved one (no old-photo flash).
  const displayUrl = file !== null ? previewUrl : savedPhotoUrl;
  const uploading = state === "uploading";
  const failed = state === "failed" && file !== null;
  const customerCanSee =
    displayUrl !== null && !uploading && !failed &&
    (savedPhotoUrl !== null || state === "done");

  let statusLine: string;
  if (uploading) {
    statusLine = "Uploading photo";
  } else if (state === "done") {
    statusLine = "Photo attached - customer can see this on tracking";
  } else if (state === "failed" && errorMessage !== null) {
    statusLine = errorMessage;
  } else if (displayUrl !== null) {
    statusLine = "Photo attached - customer can see this on tracking";
  } else {
    statusLine = "No order photo yet.";
  }

  const fadeTransition = { duration: reduced ? 0 : 0.2, ease: EASE_OUT };

  return (
    <div className="space-y-3">
      {displayUrl === null && !uploading ? (
        <label
          className={`cy-press flex ${frameClass} cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed px-3 text-center text-sm font-medium text-[#5f5a86] focus-within:ring-2 focus-within:ring-[#7D78A3] focus-within:ring-offset-2 ${
            state === "failed" ? "border-red-300" : "border-[#A29CBB]"
          }`}
        >
          <span aria-hidden="true" className="text-2xl leading-none">
            +
          </span>
          Add order photo
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(event) => {
              const picked =
                event.target.files && event.target.files[0]
                  ? event.target.files[0]
                  : null;
              attach(picked);
              event.target.value = "";
            }}
          />
        </label>
      ) : (
        <div
          className={`relative overflow-hidden rounded-xl border border-gray-200 bg-gray-50 ${frameClass}`}
        >
          {displayUrl !== null ? (
            <motion.img
              key={displayUrl}
              src={displayUrl}
              alt={`Contents of order ${orderCode}`}
              initial={reduced ? false : { scale: 0.94, opacity: 0.6 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={fadeTransition}
              className="h-full w-full object-cover"
            />
          ) : null}

          <AnimatePresence>
            {uploading ? (
              <motion.div
                key="uploading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={fadeTransition}
                className="absolute inset-0 flex items-center justify-center bg-black/35"
              >
                <UploadRing complete={false} />
              </motion.div>
            ) : null}
            {showDone ? (
              <motion.div
                key="done"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={fadeTransition}
                className="absolute inset-0 flex items-center justify-center bg-black/30"
              >
                <UploadRing complete />
              </motion.div>
            ) : null}
            {failed ? (
              <motion.div
                key="failed"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={fadeTransition}
                className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/55 px-3 text-center"
              >
                <span className="text-sm font-medium text-white">
                  Not uploaded
                </span>
                <button
                  type="button"
                  onClick={retry}
                  className="cy-press inline-flex min-h-touch items-center justify-center rounded-lg bg-white px-5 text-sm font-semibold text-[#5f5a86]"
                >
                  Retry
                </button>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      )}

      <AnimatePresence>
        {customerCanSee ? (
          <motion.span
            key="customer-tag"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={fadeTransition}
            className="inline-flex items-center gap-1.5 rounded-full bg-cy-brand/10 px-3 py-1 text-sm font-medium text-cy-deep md:text-xs"
          >
            <CheckDraw size={14} strokeWidth={3} colorClassName="text-cy-deep" />
            Customer can see this
          </motion.span>
        ) : null}
      </AnimatePresence>

      <p
        role="status"
        aria-live="polite"
        className={`text-sm md:text-xs ${
          state === "failed" ? "text-red-700" : "text-gray-600"
        }`}
      >
        {statusLine}
      </p>
    </div>
  );
};

export default PackingPhotoPanel;
