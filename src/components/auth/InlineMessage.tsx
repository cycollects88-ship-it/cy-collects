import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EASE_OUT, useMotionPreference } from "../motion";

/** Visual tone of an InlineMessage. */
export type InlineMessageTone = "error" | "success" | "info";

/** Props for InlineMessage. */
export type InlineMessageProps = {
  /** Text to show. null or empty hides the message (it fades out). */
  message: string | null;
  /** Tone. Default "error". */
  tone?: InlineMessageTone;
  /** Optional extra content under the text (for example a "Resend" button). */
  children?: React.ReactNode;
  /** Extra classes for the box (spacing). */
  className?: string;
};

/** Tailwind classes per tone. Error is a calm rose tint, not a harsh red alarm. */
const TONE_CLASS: Record<InlineMessageTone, string> = {
  error: "border-rose-200 bg-rose-50 text-rose-700",
  success: "border-cy-brand/30 bg-cy-brand/10 text-cy-deep",
  info: "border-gray-200 bg-white text-gray-700",
};

/**
 * A short message that slides in about 150ms (8px, opacity) and fades out.
 * Errors use role="alert", everything else role="status", so screen readers
 * announce changes. Under reduced motion it only fades (no slide).
 */
export function InlineMessage({
  message,
  tone = "error",
  children,
  className = "",
}: InlineMessageProps): React.ReactElement {
  const { reduced } = useMotionPreference();
  const visible = message !== null && message.length > 0;

  return (
    <AnimatePresence initial={false}>
      {visible ? (
        <motion.div
          key="inline-message"
          role={tone === "error" ? "alert" : "status"}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.15, ease: EASE_OUT }}
          className={`rounded-lg border px-4 py-3 text-sm ${TONE_CLASS[tone]} ${className}`}
        >
          <p>{message}</p>
          {children}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export default InlineMessage;
