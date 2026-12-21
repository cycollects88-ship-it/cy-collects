import React from "react";
import type { BatchShareInfo } from "../../../ops";
import { ArrivalHighlight } from "../../../components/motion";
import { CopyLinkButton, type CopyLinkState } from "./CopyLinkButton";

const SECTION_CLASS =
  "rounded-xl border border-gray-200 bg-white p-4 shadow-sm";

const openLinkButtonClass =
  "cy-press inline-flex min-h-touch flex-1 items-center justify-center rounded-lg border border-cy-brand bg-white px-4 text-base font-semibold text-cy-deep hover:bg-cy-soft/20 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none sm:px-5";

const copyPrimaryClass =
  "flex-1 rounded-lg bg-cy-brand px-4 text-base font-semibold text-white hover:bg-cy-deep disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none sm:min-w-[12rem]";

export type DropShareStoreLinkCardProps = {
  shareInfo: BatchShareInfo | null;
  copyState: CopyLinkState;
  onCopy: () => void;
  /** Increments on each successful copy; drives the link highlight. */
  copyCount: number;
  busy: boolean;
  /** Manual-copy fallback when the clipboard API fails. */
  infoMessage: string | null;
  /** Emphasize copy as the main job (warn screen). Default false. */
  prominent?: boolean;
};

/**
 * Store scanner link for Prepare drop: URL preview, copy, and open in a new tab.
 * Copy never changes order status.
 */
export function DropShareStoreLinkCard({
  shareInfo,
  copyState,
  onCopy,
  copyCount,
  busy,
  infoMessage,
  prominent = false,
}: DropShareStoreLinkCardProps): React.ReactElement {
  const openStoreLink = (): void => {
    if (shareInfo === null || busy) {
      return;
    }
    window.open(shareInfo.scannerUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <section
      className={[
        SECTION_CLASS,
        prominent ? "border-cy-brand/25 bg-gradient-to-b from-cy-soft/15 to-white" : "",
      ].join(" ")}
      aria-label="Share store link"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-cy-muted">
            Store pickup
          </p>
          <h2 className="mt-0.5 text-lg font-semibold text-gray-900">
            Share store link
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            Send this to the store helper. No account needed. Copying the link
            does not mark bags ready.
          </p>
        </div>
        {shareInfo?.isClosed ? (
          <span className="inline-flex shrink-0 rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-700">
            Batch closed
          </span>
        ) : null}
      </div>

      {shareInfo !== null ? (
        <ArrivalHighlight changeKey={copyCount} className="mt-4 rounded-lg">
          <p
            title={shareInfo.scannerUrl}
            className="select-all truncate rounded-lg border border-gray-100 bg-gray-50 px-3 py-3 font-mono text-sm text-gray-800"
          >
            {shareInfo.scannerUrl}
          </p>
        </ArrivalHighlight>
      ) : (
        <p className="mt-4 text-sm text-gray-500">Store link is not available.</p>
      )}

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <CopyLinkButton
          state={copyState}
          onClick={onCopy}
          disabled={busy || shareInfo === null}
          className={copyPrimaryClass}
        />
        <button
          type="button"
          onClick={openStoreLink}
          disabled={busy || shareInfo === null}
          className={openLinkButtonClass}
        >
          Open store link
        </button>
      </div>

      {infoMessage !== null ? (
        <div
          role="status"
          className="mt-3 select-all break-words rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900"
        >
          {infoMessage}
        </div>
      ) : null}

      {shareInfo !== null && shareInfo.isClosed ? (
        <p className="mt-3 text-sm text-gray-600">
          All orders collected. The link is for reference only.
        </p>
      ) : null}
    </section>
  );
}

export default DropShareStoreLinkCard;