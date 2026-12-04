/**
 * Soft signup card A — dismissible “create account / save orders?” (non-blocking).
 * Wires to /register with tracking context; phone attach on signup is AGENT-08.
 */

import React from "react";
import { Link } from "react-router-dom";
import { buildSoftSignupRegisterPath } from "../ops/guestAttach";
import { CY_BRAND } from "./brand";

export interface SoftSignupCardProps {
  onDismiss: () => void;
  /** Optional tracking order code — returned to register as soft-signup context. */
  orderCode?: string;
}

/**
 * Non-blocking soft signup prompt for the public tracking page.
 */
export function SoftSignupCard(props: SoftSignupCardProps): React.ReactElement {
  const { onDismiss, orderCode } = props;
  const registerPath = buildSoftSignupRegisterPath(
    orderCode !== undefined && orderCode.trim().length > 0 ? orderCode : null
  );

  return (
    <aside
      className="rounded-2xl border px-4 py-4 sm:px-5"
      style={{
        borderColor: "#D8D4E8",
        background:
          "linear-gradient(135deg, rgba(125,120,163,0.08) 0%, rgba(255,255,255,0.95) 55%)",
        fontFamily: "\"Outfit\", sans-serif",
      }}
      aria-label="Create account"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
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
              className="inline-flex items-center justify-center rounded-lg px-3 py-2 text-sm font-medium text-white transition-colors"
              style={{ backgroundColor: CY_BRAND.brand }}
            >
              Create account
            </Link>
            <button
              type="button"
              onClick={onDismiss}
              className="inline-flex items-center justify-center rounded-lg px-3 py-2 text-sm font-medium transition-colors"
              style={{ color: CY_BRAND.brandDeep, backgroundColor: "transparent" }}
            >
              Not now
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 rounded-md p-1 text-sm"
          style={{ color: CY_BRAND.muted }}
          aria-label="Dismiss create account card"
        >
          ✕
        </button>
      </div>
    </aside>
  );
}
