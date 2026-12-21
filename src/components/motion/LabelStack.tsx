import React from "react";

/** One label inside a LabelStack. */
export type LabelStackItem = {
  /** Unique key; matched against `activeKey`. */
  key: string;
  /** Content shown when this item is active (text, icons, spinner). */
  node: React.ReactNode;
};

/** Props for LabelStack. */
export type LabelStackProps = {
  /** All possible labels. Every one is rendered so the widest sets the width. */
  items: LabelStackItem[];
  /** Key of the label to show now. */
  activeKey: string;
  /** Extra classes for the grid wrapper. */
  className?: string;
};

/**
 * Stacks every label in the same grid cell and shows only the active one.
 * Because all labels stay in the DOM, the container is always as wide as the
 * widest label, so swapping idle/busy/success never changes the width and
 * nothing jumps. Inactive labels are hidden from assistive tech.
 */
export function LabelStack({ items, activeKey, className = "" }: LabelStackProps): React.ReactElement {
  return (
    <span className={`inline-grid items-center justify-items-center ${className}`}>
      {items.map((item) => {
        const active = item.key === activeKey;
        return (
          <span
            key={item.key}
            aria-hidden={!active}
            className={`col-start-1 row-start-1 inline-flex items-center justify-center gap-2 whitespace-nowrap transition-opacity duration-150 motion-reduce:transition-none ${
              active ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          >
            {item.node}
          </span>
        );
      })}
    </span>
  );
}

export default LabelStack;
