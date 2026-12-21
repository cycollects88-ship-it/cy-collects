import React, { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  EASE_OUT,
  FadeUp,
  SkeletonRow,
  Stagger,
  useLatest,
  useMotionPreference,
} from "./motion";

/** One link inside the sheet. */
export type MobileMenuItem = {
  /** Visible label. */
  label: string;
  /** Router path, optionally with a query string (for example "/?category=3"). */
  href: string;
};

/** Props for MobileMenuSheet. */
export type MobileMenuSheetProps = {
  /** Whether the sheet is open. */
  open: boolean;
  /** Called to close (backdrop tap, Escape, close button, or any item tap). */
  onClose: () => void;
  /** Browse links: Home, Services, then categories. */
  items: MobileMenuItem[];
  /** True while categories are still loading (shows skeleton rows). */
  itemsLoading: boolean;
};

/** Slide + fade timing shared by open and close so navigation feels continuous. */
const SHEET_TRANSITION_S = 0.2;

/** Stagger between rows in ms (the emotion doc asks for 30ms, once per open). */
const ROW_STAGGER_MS = 30;

/** Row classes: 44px tall, press response, brand hover. */
const ROW_CLASS =
  "cy-press flex min-h-touch items-center rounded-lg px-3 text-base font-medium text-gray-700 hover:bg-gray-50 hover:text-cy-deep";

/**
 * Mobile browse menu (below md). A left sheet that slides in about 200ms with a
 * backdrop fade; rows settle with a 30ms stagger each time it opens. Lists Home,
 * Services, the active categories, and a Request a Card row. Any item tap closes it
 * with the same motion it opened with.
 *
 * Accessibility: role="dialog" aria-modal, Escape closes, Tab is trapped inside,
 * focus moves to the close button on open and returns to the trigger on close, and
 * page scroll is locked while open.
 * Reduced motion: opacity only, no slide, no stagger.
 */
export function MobileMenuSheet({
  open,
  onClose,
  items,
  itemsLoading,
}: MobileMenuSheetProps): React.ReactElement {
  const { reduced } = useMotionPreference();
  const location = useLocation();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  // Always call the latest onClose from listeners without re-running the effect.
  const onCloseRef = useLatest(onClose);

  // While open: lock scroll, move focus in, trap Tab, close on Escape, restore on close.
  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    /** Escape closes; Tab wraps inside the panel. */
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") {
        return;
      }
      const panel = panelRef.current;
      if (panel === null) {
        return;
      }
      const focusable = panel.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
      if (focusable.length === 0) {
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [open, onCloseRef]);

  /** True when this item is the page the visitor is on (for aria-current). */
  const isCurrent = (href: string): boolean => `${location.pathname}${location.search}` === href;

  const slideTransition = { duration: reduced ? 0 : SHEET_TRANSITION_S, ease: EASE_OUT };

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="mobile-menu-sheet"
          className="fixed inset-0 z-[1200] md:hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={slideTransition}
        >
          {/* Backdrop: tap to close. Not a tab stop because the close button covers keyboards. */}
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={onClose}
            className="absolute inset-0 h-full w-full cursor-default bg-black/40"
          />

          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Browse menu"
            initial={reduced ? { opacity: 0 } : { x: "-100%" }}
            animate={reduced ? { opacity: 1 } : { x: "0%" }}
            exit={reduced ? { opacity: 0 } : { x: "-100%" }}
            transition={slideTransition}
            className="absolute inset-y-0 left-0 flex w-[min(20rem,85vw)] flex-col bg-white shadow-xl"
          >
            {/* Sheet header: wordmark text (no logo changes) and a 44px close button. */}
            <div className="flex items-center justify-between border-b border-gray-100 px-4 py-2">
              <div>
                <p className="text-lg font-bold text-cy-ink">CY Collects</p>
                <p className="text-xs text-cy-muted">Trading Cards</p>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Close menu"
                className="cy-press -mr-2 flex min-h-touch min-w-touch items-center justify-center rounded-lg text-gray-600 hover:bg-gray-50"
              >
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <nav
              aria-label="Browse"
              className="flex-1 overflow-y-auto overscroll-contain px-2 py-2"
              style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 0.5rem)" }}
            >
              {/* Rows enter with a 30ms stagger, once per open (the panel remounts on open). */}
              <Stagger staggerMs={ROW_STAGGER_MS}>
                {items.map((item) => (
                  <FadeUp key={item.href}>
                    <Link
                      to={item.href}
                      onClick={onClose}
                      aria-current={isCurrent(item.href) ? "page" : undefined}
                      className={`${ROW_CLASS} ${isCurrent(item.href) ? "bg-cy-surface text-cy-deep" : ""}`}
                    >
                      {item.label}
                    </Link>
                  </FadeUp>
                ))}
                {itemsLoading ? (
                  <FadeUp>
                    <div aria-busy="true" className="px-3">
                      <SkeletonRow />
                      <SkeletonRow />
                    </div>
                  </FadeUp>
                ) : null}
                <FadeUp>
                  <hr className="my-2 border-gray-100" />
                  <Link to="/want-to-buy" onClick={onClose} className={ROW_CLASS}>
                    <span className="flex flex-col leading-tight">
                      <span>Request a Card</span>
                      <span className="text-xs font-normal text-cy-muted">Looking for something?</span>
                    </span>
                  </Link>
                </FadeUp>
              </Stagger>
            </nav>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export default MobileMenuSheet;
