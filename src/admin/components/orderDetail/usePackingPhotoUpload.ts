import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../../../utils/supabase-client";
import { uploadPackingPhoto } from "../../../ops";
import { useLatest } from "../../../components/motion";

/** Where the current photo upload stands. */
export type PhotoUploadState = "idle" | "uploading" | "failed" | "done";

/** Shown whenever the upload or the save fails. Never developer text. */
export const PHOTO_UPLOAD_FAILED_MESSAGE =
  "Couldn't upload the photo. It is still here - tap Retry.";

/** Shown when the picked file is not an image. */
export const PHOTO_NOT_AN_IMAGE_MESSAGE =
  "That file is not a photo. Choose an image.";

export interface UsePackingPhotoUploadOptions {
  /** The order the photo belongs to. */
  orderId: string;
  /** Order code, used as the storage file name hint. */
  orderCode: string;
  /** Called after the photo is saved on the order (refetch the order here). */
  onSaved: () => void;
}

export interface UsePackingPhotoUploadResult {
  /** The file the seller picked, kept so Retry never loses it. */
  file: File | null;
  /** Object URL for the picked file; revoked on replace and unmount. */
  previewUrl: string | null;
  state: PhotoUploadState;
  /** Plain-words message for the failed state, otherwise null. */
  errorMessage: string | null;
  /** Starts an upload for a newly picked file. Ignored while uploading. */
  attach: (file: File | null) => void;
  /** Uploads the same file again after a failure. */
  retry: () => void;
}

/**
 * Owns the packing photo flow for one order: keeps the picked File, builds an
 * object-URL preview (revoked on replace and unmount), runs the upload plus
 * the `ops_orders.packing_photo_ref` update, and exposes a Retry that reuses
 * the same File. Uses the existing `uploadPackingPhoto` as is (no progress
 * callback exists, so the UI shows an indeterminate ring).
 *
 * @param options - Order identity and the saved callback.
 * @returns Photo state and actions.
 */
export function usePackingPhotoUpload(
  options: UsePackingPhotoUploadOptions
): UsePackingPhotoUploadResult {
  const { orderId, orderCode } = options;
  const onSavedRef = useLatest(options.onSaved);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [state, setState] = useState<PhotoUploadState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  /** Bumped per run and on unmount so late results of old runs are ignored. */
  const runIdRef = useRef<number>(0);

  // One object URL per picked file; the cleanup revokes it (replace or unmount).
  useEffect(() => {
    if (file === null) {
      setPreviewUrl(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  // Ignore results that arrive after the page is gone.
  useEffect(() => {
    return () => {
      runIdRef.current += 1;
    };
  }, []);

  const run = useCallback(
    async (target: File): Promise<void> => {
      runIdRef.current += 1;
      const runId = runIdRef.current;
      setState("uploading");
      setErrorMessage(null);

      try {
        const url = await uploadPackingPhoto(supabase, target, orderCode);
        if (url === null) {
          throw new Error("Packing photo upload returned no URL.");
        }
        const { error } = await supabase
          .from("ops_orders")
          .update({
            packing_photo_ref: url,
            updated_at: new Date().toISOString(),
          })
          .eq("id", orderId);
        if (error) {
          throw error;
        }
        if (runIdRef.current !== runId) {
          return;
        }
        setState("done");
        onSavedRef.current?.();
      } catch (err) {
        // Raw error stays in the console; the thumbnail stays on screen.
        console.error("Packing photo save failed:", err);
        if (runIdRef.current !== runId) {
          return;
        }
        const notImage =
          err instanceof Error &&
          err.message.startsWith("Order photo must be an image");
        if (notImage) {
          // A non-image has nothing worth keeping on screen.
          setFile(null);
        }
        setState("failed");
        setErrorMessage(
          notImage ? PHOTO_NOT_AN_IMAGE_MESSAGE : PHOTO_UPLOAD_FAILED_MESSAGE
        );
      }
    },
    [orderCode, orderId, onSavedRef]
  );

  const attach = useCallback(
    (next: File | null): void => {
      if (next === null || state === "uploading") {
        return;
      }
      setFile(next);
      void run(next);
    },
    [run, state]
  );

  const retry = useCallback((): void => {
    if (file === null || state === "uploading") {
      return;
    }
    void run(file);
  }, [file, run, state]);

  return { file, previewUrl, state, errorMessage, attach, retry };
}
