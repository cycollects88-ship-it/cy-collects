/**
 * Customer-facing status stepper — honest Packed label when status is packed.
 */

import React from "react";
import {
  ORDER_STATUSES,
  ORDER_STATUS_CUSTOMER_LABELS,
  type OrderStatus,
} from "../ops/types";
import { CY_BRAND } from "./brand";

export interface StatusStepperProps {
  status: OrderStatus;
}

/**
 * Returns true when a status step has been reached or passed.
 */
function isStepReached(current: OrderStatus, step: OrderStatus): boolean {
  return ORDER_STATUSES.indexOf(step) <= ORDER_STATUSES.indexOf(current);
}

/**
 * Horizontal / wrap status progress for Confirmed → Collected.
 */
export function StatusStepper(props: StatusStepperProps): React.ReactElement {
  const { status } = props;

  return (
    <ol className="flex flex-wrap items-center justify-center gap-2 sm:gap-3" aria-label="Order status">
      {ORDER_STATUSES.map((step, index) => {
        const reached = isStepReached(status, step);
        const isCurrent = step === status;
        const label = ORDER_STATUS_CUSTOMER_LABELS[step];

        return (
          <li key={step} className="flex items-center gap-2 sm:gap-3">
            {index > 0 ? (
              <span
                className="hidden h-px w-4 sm:block"
                style={{ backgroundColor: reached ? CY_BRAND.brand : "#D4D1E0" }}
                aria-hidden="true"
              />
            ) : null}
            <span
              className={[
                "inline-flex items-center rounded-full px-3 py-1 text-xs font-medium sm:text-sm",
                isCurrent ? "text-white shadow-sm" : "",
              ].join(" ")}
              style={{
                backgroundColor: isCurrent
                  ? CY_BRAND.brand
                  : reached
                    ? CY_BRAND.brandSoft
                    : "#E8E6F0",
                color: isCurrent ? "#FFFFFF" : reached ? "#FFFFFF" : CY_BRAND.muted,
                fontFamily: "\"Outfit\", sans-serif",
              }}
              aria-current={isCurrent ? "step" : undefined}
            >
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
