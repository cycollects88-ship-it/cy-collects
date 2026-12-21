import React from "react";

export interface PhotoAttachButtonProps {
  /** Visible label, for example "Add photo" or "Replace photo". */
  label: string;
  /** Disables the picker (for example while an upload runs). */
  disabled?: boolean;
  /** Called with the chosen file (or null if the picker was cancelled). */
  onFile: (file: File | null) => void;
  /** Visual classes (background, text, radius). Structural classes are added. */
  className?: string;
}

/**
 * Big file-picker button. The real input is visually hidden but still
 * focusable, so keyboard users can reach it; the label shows a focus ring.
 * The OS camera/library sheet owns the shutter, so feedback starts when the
 * file comes back through `onFile`.
 */
const PhotoAttachButton: React.FC<PhotoAttachButtonProps> = ({
  label,
  disabled = false,
  onFile,
  className = "",
}) => {
  return (
    <label
      className={`cy-press inline-flex min-h-touch min-w-touch items-center justify-center px-4 text-base font-medium focus-within:ring-2 focus-within:ring-[#7D78A3] focus-within:ring-offset-2 md:text-sm ${
        disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
      } ${className}`}
      aria-disabled={disabled}
    >
      {label}
      <input
        type="file"
        accept="image/*"
        className="sr-only"
        disabled={disabled}
        onChange={(event) => {
          const picked =
            event.target.files && event.target.files[0]
              ? event.target.files[0]
              : null;
          onFile(picked);
          // Let the same file be chosen again later (for example after a failure).
          event.target.value = "";
        }}
      />
    </label>
  );
};

export default PhotoAttachButton;
