/**
 * Packing photo for the customer (AGENT-UX-04): a reserved image box so the
 * page never jumps, a blur-up fade-in when the file arrives, and tap to enlarge
 * with a zoom from the thumbnail (shared element via framer layoutId).
 * Closes on backdrop tap, the close button, or Escape. Reduced motion: no zoom,
 * no blur, the photo and the viewer simply appear.
 */

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { EASE_OUT, TRANSITION_INSTANT, useMotionPreference } from "../components/motion";
import { CY_BRAND } from "./brand";

export interface PackingPhotoProps {
  /** Photo URL. */
  src: string;
  /** Accessible description of the photo. */
  alt: string;
  /** Extra classes for the reserved box (for example rounding). */
  className?: string;
}

/** Aspect ratio reserved for the photo box (width over height). */
const PHOTO_ASPECT = 4 / 3;

/**
 * Lightbox viewer, rendered in a portal so no transformed ancestor can break
 * its fixed positioning.
 */
function PhotoViewer(props: {
  src: string;
  alt: string;
  layoutId: string;
  onClose: () => void;
}): React.ReactElement {
  const { src, alt, layoutId, onClose } = props;
  const { reduced } = useMotionPreference();
  const closeRef = useRef<HTMLButtonElement | null>(null);

  // Escape closes, page scroll is locked, focus moves to Close.
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const zoomTransition = reduced ? TRANSITION_INSTANT : { duration: 0.28, ease: EASE_OUT };

  return (
    <motion.div
      className="fixed inset-0 flex items-center justify-center p-4"
      style={{ zIndex: 1200, backgroundColor: "rgba(44,42,58,0.82)" }}
      role="dialog"
      aria-modal="true"
      aria-label="Order photo"
      initial={reduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={reduced ? TRANSITION_INSTANT : { duration: 0.2, ease: EASE_OUT }}
      onClick={onClose}
    >
      <motion.div
        layoutId={layoutId}
        className="relative overflow-hidden rounded-xl bg-[#F3F1F8]"
        style={{
          aspectRatio: PHOTO_ASPECT,
          width: ["min(100%, calc(80vh * ", String(PHOTO_ASPECT), "))"].join(""),
        }}
        transition={zoomTransition}
      >
        <img src={src} alt={alt} className="h-full w-full object-contain" />
      </motion.div>
      <button
        ref={closeRef}
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onClose();
        }}
        className="cy-press absolute right-3 top-3 inline-flex min-h-touch min-w-touch items-center justify-center rounded-full text-lg text-white"
        style={{ backgroundColor: "rgba(44,42,58,0.6)" }}
        aria-label="Close photo"
      >
        ✕
      </button>
    </motion.div>
  );
}

/**
 * Reserved-box photo with blur-up and tap-to-enlarge.
 */
export function PackingPhoto(props: PackingPhotoProps): React.ReactElement {
  const { src, alt, className = "" } = props;
  const { reduced } = useMotionPreference();
  const layoutId = useId();
  const [loaded, setLoaded] = useState<boolean>(false);
  const [failed, setFailed] = useState<boolean>(false);
  const [open, setOpen] = useState<boolean>(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);

  // A cached image can finish before React attaches onLoad.
  useEffect(() => {
    setLoaded(false);
    setFailed(false);
    const image = imageRef.current;
    if (image !== null && image.complete && image.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [src]);

  const handleClose = useCallback((): void => {
    setOpen(false);
    // Hand focus back to the thumbnail once the viewer is gone.
    window.setTimeout(() => {
      triggerRef.current?.focus();
    }, 0);
  }, []);

  const showPhoto = loaded && !failed;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          if (showPhoto) {
            setOpen(true);
          }
        }}
        className={`cy-press relative block w-full overflow-hidden bg-[#F3F1F8] ${className}`}
        style={{ aspectRatio: PHOTO_ASPECT }}
        aria-label={showPhoto ? "Enlarge order photo" : "Order photo is loading"}
        aria-busy={!loaded && !failed}
      >
        {/* Soft placeholder under the photo while it loads. */}
        {!loaded && !failed ? (
          <span aria-hidden="true" className="cy-skeleton absolute inset-0 bg-cy-brand/10" />
        ) : null}

        {failed ? (
          <span
            className="absolute inset-0 flex items-center justify-center px-4 text-center text-sm"
            style={{ color: CY_BRAND.muted }}
          >
            The photo could not load. Tap Refresh at the top to try again.
          </span>
        ) : null}

        {open ? null : (
          <motion.div
            layoutId={layoutId}
            className="absolute inset-0"
            transition={reduced ? TRANSITION_INSTANT : { duration: 0.28, ease: EASE_OUT }}
          >
            <img
              ref={imageRef}
              src={src}
              alt={alt}
              onLoad={() => {
                setLoaded(true);
              }}
              onError={() => {
                setFailed(true);
              }}
              className="h-full w-full object-contain"
              style={{
                opacity: loaded ? 1 : 0,
                filter: loaded || reduced ? "blur(0px)" : "blur(14px)",
                transform: loaded || reduced ? "scale(1)" : "scale(1.04)",
                transition: reduced ? "none" : "opacity 400ms ease-out, filter 400ms ease-out, transform 400ms ease-out",
              }}
            />
          </motion.div>
        )}
      </button>

      {createPortal(
        <AnimatePresence>
          {open ? (
            <PhotoViewer src={src} alt={alt} layoutId={layoutId} onClose={handleClose} />
          ) : null}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}
