import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { EASE_OUT, useMotionPreference } from "./motion";

/** Props for AccountMenu. */
export type AccountMenuProps = {
  /** The signed-in user's email (used for the initial and the short name). */
  email: string | undefined;
  /** Shows the Admin Panel link when true. */
  isAdmin: boolean;
  /** True once, right after login, so the avatar pops to confirm "you are in". */
  popAvatar: boolean;
  /** Signs the user out. */
  onSignOut: () => Promise<void>;
};

/** Row classes: 44px tall, press response. */
const MENU_ROW_CLASS =
  "cy-press flex min-h-touch w-full items-center px-4 text-left text-sm text-gray-700 hover:bg-gray-100";

/**
 * Account menu for signed-in users. Opens on TAP (no hover needed), closes on an
 * outside tap, Escape, or choosing an item. The panel scales and fades from the
 * avatar corner in about 150ms. After login the avatar pops once.
 * Reduced motion: opacity only, no scale or pop.
 */
export function AccountMenu({
  email,
  isAdmin,
  popAvatar,
  onSignOut,
}: AccountMenuProps): React.ReactElement {
  const { reduced } = useMotionPreference();
  const location = useLocation();
  const [open, setOpen] = useState<boolean>(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const shortName = email !== undefined ? email.split("@")[0] : "Account";
  const initial = email !== undefined && email.length > 0 ? email.charAt(0).toUpperCase() : "?";

  // Close when the route changes (a menu link was followed).
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  // While open: outside pointer-down and Escape close the menu.
  useEffect(() => {
    if (!open) {
      return undefined;
    }
    /** Closes when the press lands outside the menu root. */
    const handlePointerDown = (event: PointerEvent): void => {
      const root = rootRef.current;
      if (root !== null && event.target instanceof Node && !root.contains(event.target)) {
        setOpen(false);
      }
    };
    /** Escape closes and returns focus to the avatar button. */
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  /** Closes the menu, then signs out. */
  const handleSignOut = async (): Promise<void> => {
    setOpen(false);
    await onSignOut();
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls="account-menu-panel"
        aria-label="Account menu"
        onClick={() => setOpen((previous) => !previous)}
        className="cy-press flex min-h-touch min-w-touch max-w-touch shrink-0 items-center justify-center space-x-2 rounded-lg px-1 text-white hover:text-white/80 max-md:px-0 max-md:space-x-0 sm:max-w-none"
      >
        {/* Avatar pops once right after login; otherwise it is still. */}
        <motion.span
          initial={{ scale: 1 }}
          animate={popAvatar && !reduced ? { scale: [0.6, 1.15, 1] } : { scale: 1 }}
          transition={{ duration: 0.35, ease: EASE_OUT }}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20"
        >
          <span className="text-sm font-medium">{initial}</span>
        </motion.span>
        <span className="hidden sm:block">{shortName}</span>
        <svg
          className={`hidden h-4 w-4 md:block transition-transform duration-150 ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            key="account-menu-panel"
            id="account-menu-panel"
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
            transition={{ duration: reduced ? 0 : 0.15, ease: EASE_OUT }}
            style={{ transformOrigin: "top right" }}
            className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-lg border border-gray-200 bg-white py-2 shadow-lg"
          >
            {isAdmin ? (
              <Link to="/admin" onClick={() => setOpen(false)} className={MENU_ROW_CLASS}>
                Admin Panel
              </Link>
            ) : null}
            <Link to="/profile" onClick={() => setOpen(false)} className={MENU_ROW_CLASS}>
              My Profile
            </Link>
            <hr className="my-2" />
            <button
              type="button"
              onClick={() => {
                void handleSignOut();
              }}
              className={`${MENU_ROW_CLASS} text-red-600 hover:bg-red-50`}
            >
              Sign Out
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export default AccountMenu;
