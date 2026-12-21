import React from "react";

export type AdminModalCloseVariant = "onPurple" | "onWhite";

interface AdminModalCloseButtonProps {
  onClose: () => void;
  variant?: AdminModalCloseVariant;
  disabled?: boolean;
  label?: string;
}

/**
 * Top-right close control for admin modals (44px touch target).
 */
export const AdminModalCloseButton: React.FC<AdminModalCloseButtonProps> = ({
  onClose,
  variant = "onWhite",
  disabled = false,
  label = "Close",
}) => {
  const variantClass =
    variant === "onPurple"
      ? "text-white/90 hover:text-white hover:bg-white/20 disabled:opacity-50"
      : "text-gray-500 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-50";

  return (
    <button
      type="button"
      onClick={onClose}
      disabled={disabled}
      aria-label={label}
      className={`cy-press inline-flex min-h-touch min-w-touch flex-shrink-0 self-center items-center justify-center rounded-lg transition-colors duration-200 ${variantClass}`}
    >
      <svg
        className="h-6 w-6"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M6 18L18 6M6 6l12 12"
        />
      </svg>
    </button>
  );
};