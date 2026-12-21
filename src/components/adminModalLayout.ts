/**
 * Shared layout classes for admin form modals so the panel stays inset from
 * the viewport and the dimmed backdrop remains visible (figure-ground).
 */

/** Full-screen overlay: padding creates gap around the dialog on all sides. */
export const ADMIN_MODAL_OVERLAY_CLASS =
  "fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-black/50 p-4 pt-[max(1rem,env(safe-area-inset-top,0px))] pb-[max(1rem,env(safe-area-inset-bottom,0px))]";

/** Panel height cap: never taller than viewport minus overlay padding. */
export const ADMIN_MODAL_PANEL_MAX_HEIGHT_CLASS =
  "max-h-[min(90dvh,calc(100dvh-2rem))]";

const ADMIN_MODAL_PANEL_BASE =
  `w-full overflow-y-auto rounded-2xl border-0 bg-white shadow-2xl ${ADMIN_MODAL_PANEL_MAX_HEIGHT_CLASS}`;

export const ADMIN_MODAL_PANEL_WIDE_CLASS = `${ADMIN_MODAL_PANEL_BASE} max-w-2xl`;

export const ADMIN_MODAL_PANEL_NARROW_CLASS = `${ADMIN_MODAL_PANEL_BASE} max-w-md`;

/** Confirm / alert dialogs (z-50 stack). */
export const ADMIN_DIALOG_OVERLAY_WRAPPER_CLASS =
  "fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4 pt-[max(1rem,env(safe-area-inset-top,0px))] pb-[max(1rem,env(safe-area-inset-bottom,0px))]";

export const ADMIN_DIALOG_PANEL_CLASS = `w-full max-w-md transform transition-all rounded-xl bg-white shadow-2xl ${ADMIN_MODAL_PANEL_MAX_HEIGHT_CLASS} overflow-y-auto`;

/** Single-line modal title row (title + close). */
export const ADMIN_MODAL_HEADER_ROW_CLASS =
  "flex items-center justify-between gap-3";

/** Modal title row when the left block has a subtitle (purple headers, dialogs). */
export const ADMIN_MODAL_HEADER_ROW_WITH_BODY_CLASS =
  "flex items-start justify-between gap-3";

export const ADMIN_MODAL_HEADER_TITLE_BLOCK_CLASS = "min-w-0 flex-1";