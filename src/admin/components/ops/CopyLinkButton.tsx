import React from "react";
import { CheckDraw, LabelStack } from "../../../components/motion";
import type { LabelStackItem } from "../../../components/motion";

/** The three looks of the copy control. */
export type CopyLinkState = "idle" | "busy" | "copied";

/** Props for CopyLinkButton. */
export type CopyLinkButtonProps = {
  /** Current look; the parent owns it and returns it to idle about 1.5s after "copied". */
  state: CopyLinkState;
  /** Tap handler. Ignored unless the state is idle. */
  onClick: () => void;
  /** Label while idle. Default "Copy store link". */
  idleLabel?: string;
  /** Disables the control (only while idle). */
  disabled?: boolean;
  /** Visual classes (background, border, text, padding, radius, width). */
  className?: string;
};

/** Two overlapping sheets: the "copy" icon. */
function CopyIcon(): React.ReactElement {
  return (
    <svg
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="shrink-0"
    >
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V6a2 2 0 0 1 2-2h9" />
    </svg>
  );
}

/**
 * Copy control with a fixed width: the icon morphs from copy to a drawn check
 * and the label becomes "Copied" (T1). Every label stays in one grid cell, so
 * the width never changes. Includes `cy-press` and a 44px minimum height.
 * Reduced motion: the labels swap and the check is already drawn.
 */
export function CopyLinkButton({
  state,
  onClick,
  idleLabel = "Copy store link",
  disabled = false,
  className = "",
}: CopyLinkButtonProps): React.ReactElement {
  const items: LabelStackItem[] = [
    {
      key: "idle",
      node: (
        <>
          <CopyIcon />
          {idleLabel}
        </>
      ),
    },
    { key: "busy", node: "Copying" },
    {
      key: "copied",
      node: (
        <>
          <CheckDraw size={18} strokeWidth={3} play={state === "copied"} />
          Copied
        </>
      ),
    },
  ];
  const blocked = state !== "idle" || disabled;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (!blocked) {
            onClick();
          }
        }}
        aria-busy={state === "busy"}
        aria-disabled={blocked}
        disabled={disabled && state === "idle"}
        className={[
          "cy-press inline-flex min-h-touch min-w-touch items-center justify-center",
          blocked ? "cursor-not-allowed" : "",
          className,
        ].join(" ")}
      >
        <LabelStack items={items} activeKey={state} />
      </button>
      {/* Announce the result for screen readers */}
      <span role="status" className="sr-only">
        {state === "copied" ? "Copied" : ""}
      </span>
    </>
  );
}

export default CopyLinkButton;
