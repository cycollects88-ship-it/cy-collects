import React, { useEffect, useRef, useState } from "react";
import { MOTION_Z_INDEX } from "./motionTokens";

/** Props for StickyActionBar. */
export type StickyActionBarProps = {
  /** The primary phone actions (buttons or links). Each gets a 44px minimum height. */
  children: React.ReactNode;
  /** Extra classes for the bar surface (background, border). */
  className?: string;
};

/** Fallback spacer height in px before the bar has been measured. */
const FALLBACK_BAR_HEIGHT_PX = 80;

/**
 * Fixed bottom bar for primary phone actions. Pads for the iOS home indicator
 * with env(safe-area-inset-bottom), gives direct children a 44px minimum
 * touch height, sits below Toast and the UndoRibbon, and renders a spacer of
 * the bar's measured height so page content is never covered. Place it as the
 * LAST child of the page content. The bar itself has no motion.
 * Tip: pair with UndoRibbon `offsetBottomPx` so the ribbon floats above it.
 */
export function StickyActionBar({ children, className = "" }: StickyActionBarProps): React.ReactElement {
  const barRef = useRef<HTMLDivElement | null>(null);
  const [barHeight, setBarHeight] = useState<number>(FALLBACK_BAR_HEIGHT_PX);

  // Keep the spacer exactly as tall as the bar (content or safe area can change it).
  useEffect(() => {
    const element = barRef.current;
    if (element === null) {
      return undefined;
    }
    /** Reads the current rendered height. */
    const measure = (): void => {
      setBarHeight(Math.ceil(element.getBoundingClientRect().height));
    };
    measure();
    // Older browsers and jsdom may lack ResizeObserver; the initial measure still applies.
    if (typeof ResizeObserver === "undefined") {
      return undefined;
    }
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {/* Spacer keeps the last content row reachable above the fixed bar */}
      <div aria-hidden="true" style={{ height: barHeight }} />
      <div
        ref={barRef}
        className={`fixed inset-x-0 bottom-0 border-t border-cy-brand/15 bg-white/95 px-4 pt-3 backdrop-blur ${className}`}
        style={{
          zIndex: MOTION_Z_INDEX.stickyBar,
          paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 0.75rem)",
        }}
      >
        <div className="mx-auto flex max-w-xl items-center gap-3 [&>*]:min-h-touch">{children}</div>
      </div>
    </>
  );
}

export default StickyActionBar;
