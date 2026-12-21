import React from "react";
import { createPortal } from "react-dom";
import { AdminModalCloseButton } from "./AdminModalCloseButton";
import {
  ADMIN_DIALOG_OVERLAY_WRAPPER_CLASS,
  ADMIN_DIALOG_PANEL_CLASS,
  ADMIN_MODAL_HEADER_ROW_WITH_BODY_CLASS,
  ADMIN_MODAL_HEADER_TITLE_BLOCK_CLASS,
} from "./adminModalLayout";

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  confirmVariant?: "danger" | "primary";
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * ConfirmDialog component
 * Beautiful custom confirmation dialog to replace ugly browser confirm()
 */
const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  confirmVariant = "danger",
  onConfirm,
  onCancel,
}) => {
  const confirmButtonClass = confirmVariant === "danger"
    ? "bg-red-600 hover:bg-red-700 text-white"
    : "bg-[#7D78A3] hover:bg-[#A29CBB] text-white";

  if (!isOpen) return null;

  return createPortal(
    <>
      {/* Backdrop */}
      <button
        type="button"
        className="fixed inset-0 bg-black/50 z-50 transition-opacity"
        onClick={onCancel}
        aria-label="Close dialog"
      />
      
      {/* Modal */}
      <div className={ADMIN_DIALOG_OVERLAY_WRAPPER_CLASS}>
        <div className={ADMIN_DIALOG_PANEL_CLASS}>
          {/* Header */}
          <div className="px-6 pt-6 pb-4">
            <div className={ADMIN_MODAL_HEADER_ROW_WITH_BODY_CLASS}>
              <div className="flex min-w-0 flex-1 items-start gap-4">
                {confirmVariant === "danger" ? (
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-red-100">
                    <svg className="h-6 w-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                  </div>
                ) : (
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-blue-100">
                    <svg className="h-6 w-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                )}
                <div className={ADMIN_MODAL_HEADER_TITLE_BLOCK_CLASS}>
                  <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
                  <p className="mt-2 text-sm text-gray-600">{message}</p>
                </div>
              </div>
              <AdminModalCloseButton onClose={onCancel} variant="onWhite" />
            </div>
          </div>

          {/* Actions */}
          <div className="px-6 pb-6 flex justify-end space-x-3">
            <button
              onClick={onCancel}
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors duration-200 font-medium"
            >
              {cancelText}
            </button>
            <button
              onClick={onConfirm}
              className={`px-4 py-2 rounded-lg transition-colors duration-200 font-medium ${confirmButtonClass}`}
            >
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </>,
    document.body
  );
};

export default ConfirmDialog;

