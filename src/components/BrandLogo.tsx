import React from "react";

export type BrandLogoSize = "xs" | "sm" | "md" | "lg";

export interface BrandLogoProps {
  /** Visual size preset. */
  size?: BrandLogoSize;
  /** Extra classes on the outer frame. */
  className?: string;
  /** Screen-reader alt text (defaults to "CY Collects"). */
  alt?: string;
}

const SIZE_CLASSES: Record<BrandLogoSize, string> = {
  xs: "h-6 px-1.5 py-0.5 rounded",
  sm: "h-8 px-2 py-1 rounded-md",
  md: "h-9 px-2.5 py-1 rounded-lg",
  lg: "h-11 px-3 py-1.5 rounded-lg",
};

/**
 * Approved CY Collects wordmark (CY C[ghost]LLECTS) on its native deep-violet ground
 * so the purple lettering and ghost glow hold crisp contrast on both light and dark chrome.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = "md",
  className = "",
  alt = "CY Collects",
}) => {
  const logoSrc = `${process.env.PUBLIC_URL || ""}/cy-collects-logo.png`;

  return (
    <span
      className={[
        "inline-flex shrink-0 items-center justify-center bg-[#19112A] ring-1 ring-white/10",
        SIZE_CLASSES[size],
        className,
      ]
        .filter((part) => part.length > 0)
        .join(" ")}
    >
      <img
        src={logoSrc}
        alt={alt}
        className="h-full w-auto object-contain select-none"
        draggable={false}
      />
    </span>
  );
};

export default BrandLogo;
