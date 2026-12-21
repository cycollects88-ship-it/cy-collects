/**
 * Soft signup card A: dismissible "create account / save orders?" (non-blocking).
 * Wires to /register with tracking context; phone attach on signup is AGENT-08.
 *
 * Arrival (AGENT-UX-04): a calm slide up and fade, no bounce. All tap targets
 * are at least 44px. Dismissal behavior and storage key are unchanged.
 */

import React from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { EASE_OUT, TRANSITION_INSTANT, useMotionPreference } from "../components/motion";
import { buildSoftSignupRegisterPath } from "../ops/guestAttach";
import { CY_BRAND } from "./brand";

export interface SoftSignupCardProps {
  onDismiss: () => void;
  /** Optional tracking order code, returned to register as soft-signup context. */
  orderCode?: string;
}

/**
 * Non-blocking soft signup prompt for the public tracking page.
 */
export function SoftSignupCard(props: SoftSignupCardProps): React.ReactElement {
  const { onDismiss, orderCode } = props;
  const { reduced } = useMotionPreference();
  const registerPath = buildSoftSignupRegisterPath(
    orderCode !== undefined && orderCode.trim().length > 0 ? orderCode : null
  );

  return (
    <motion.aside
      className="rounded-2xl border px-4 py-4 sm:px-5"
      style={{
        borderColor: "#D8D4E8",
        background:
          "linear-gradient(135deg, rgba(125,120,163,0.08) 0%, rgba(255,255,255,0.95) 55%)",
        fontFamily: "\"Outfit\", sans-serif",
      }}
      aria-label="Create account"
      initial={reduced ? false : { opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduced ? TRANSITION_INSTANT : { duration: 0.5, ease: EASE_OUT }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p
            className="text-sm font-semibold"
            style={{ color: CY_BRAND.ink, fontFamily: "\"Syne\", sans-serif" }}
          >
            Save your orders?
          </p>
          <p className="mt-1 text-sm" style={{ color: CY_BRAND.muted }}>
            Create a free account with the same phone used for this order to keep
            history in one place. Tracking still works without signing up.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              to={registerPath}
              className="cy-press inline-flex min-h-touch items-center justify-center rounded-lg px-4 text-sm font-medium text-white transition-colors"
              style={{ backgroundColor: CY_BRAND.brand }}
            >
              Create account
            </Link>
            <button
              type="button"
              onClick={onDismiss}
              className="cy-press inline-flex min-h-touch items-center justify-center rounded-lg px-4 text-sm font-medium transition-colors"
              style={{ color: CY_BRAND.brandDeep, backgroundColor: "transparent" }}
            >
              Not now
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="cy-press inline-flex min-h-touch min-w-touch shrink-0 items-center justify-center rounded-md text-sm"
          style={{ color: CY_BRAND.muted }}
          aria-label="Dismiss create account card"
        >
          ✕
        </button>
      </div>
    </motion.aside>
  );
}
