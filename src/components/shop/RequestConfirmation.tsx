import React from "react";
import { CheckDraw, FadeUp, Stagger } from "../motion";

/** Props for RequestConfirmation. */
export type RequestConfirmationProps = {
  /** The card name the shopper asked for (echoed back so they feel heard). */
  cardName: string;
  /** The preferred condition they picked. */
  condition: string;
  /** True when a reference image was attached. */
  hasImage: boolean;
  /** Next actions (buttons or links) shown last. */
  actions: React.ReactNode;
};

/**
 * Confirmation card the Request a Card form folds into after a successful
 * submit: the check draws, the request is echoed back, a "what happens next"
 * line fades in, then the actions. Quiet T2 moment, no confetti, no loop.
 * Reduced motion: everything is simply there (the kit's twins handle it).
 */
export function RequestConfirmation({
  cardName,
  condition,
  hasImage,
  actions,
}: RequestConfirmationProps): React.ReactElement {
  return (
    <div role="status" className="p-8 text-center sm:p-12">
      {/* The check draws first, with a soft purple wash behind it */}
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-cy-brand/15">
        <CheckDraw size={32} strokeWidth={2.5} colorClassName="text-cy-deep" />
      </div>

      <Stagger staggerMs={90} delayMs={150}>
        <FadeUp>
          <h3 className="mb-4 text-2xl font-semibold text-gray-900">Got it - we'll look</h3>
        </FadeUp>

        {/* Echo of what they asked for */}
        <FadeUp>
          <div className="mx-auto mb-5 max-w-md rounded-lg border border-cy-brand/20 bg-cy-surface p-4 text-left">
            <p className="text-xs font-medium uppercase tracking-wide text-cy-muted">You asked for</p>
            <p className="mt-1 break-words text-lg font-semibold text-cy-ink">{cardName}</p>
            <p className="mt-1 text-sm text-cy-muted">
              {hasImage ? `Condition: ${condition}. Reference image attached.` : `Condition: ${condition}.`}
            </p>
          </div>
        </FadeUp>

        {/* What happens next */}
        <FadeUp>
          <p className="mx-auto mb-6 max-w-md text-gray-600">
            Next, we search our network of suppliers and collectors. If we find it, we'll contact you with details. No obligation to buy.
          </p>
        </FadeUp>

        <FadeUp>{actions}</FadeUp>
      </Stagger>
    </div>
  );
}

export default RequestConfirmation;
