import React from "react";

export type BrandLogoSize = "xs" | "sm" | "md" | "lg";
export type BrandLogoSurface = "purple" | "dark" | "light";

export interface BrandLogoProps {
  /** Visual size preset. */
  size?: BrandLogoSize;
  /**
   * Background surface the logo sits on:
   * - "purple" (default): transparent deep-indigo variant for #7D78A3 brand headers/sidebars
   * - "dark": transparent original purple variant for dark/charcoal surfaces (e.g. footer)
   * - "light": brand-purple backing with deep-indigo variant so white lettering stays legible on white cards
   */
  surface?: BrandLogoSurface;
  /** Extra classes on the outer wrapper. */
  className?: string;
  /** Screen-reader alt text (defaults to "CY Collects"). */
  alt?: string;
}

const TRANSPARENT_SIZE_CLASSES: Record<BrandLogoSize, string> = {
  xs: "h-5",
  sm: "h-7",
  md: "h-8",
  lg: "h-10",
};

const LIGHT_SIZE_CLASSES: Record<BrandLogoSize, string> = {
  xs: "h-6 px-2 py-0.5 rounded-md bg-[#7D78A3]",
  sm: "h-8 px-2.5 py-1 rounded-lg bg-[#7D78A3]",
  md: "h-9 px-3 py-1.5 rounded-lg bg-[#7D78A3]",
  lg: "h-11 px-3.5 py-2 rounded-xl bg-[#7D78A3]",
};

/**
 * Approved CY Collects wordmark (CY C[ghost]LLECTS) with transparent background.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = "md",
  surface = "purple",
  className = "",
  alt = "CY Collects",
}) => {
  const filename =
    surface === "dark" ? "cy-collects-logo.png" : "cy-collects-logo-indigo.png";
  const logoSrc = `${process.env.PUBLIC_URL || ""}/${filename}`;
  const sizeClass =
    surface === "light"
      ? LIGHT_SIZE_CLASSES[size]
      : TRANSPARENT_SIZE_CLASSES[size];

  return (
    <span
      className={[
        "inline-flex shrink-0 items-center justify-center",
        sizeClass,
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
