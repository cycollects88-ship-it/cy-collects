/**
 * Packing photo upload (sales/confirmation proof of contents).
 * Does NOT change order status to packed — status packed is Packing page only.
 *
 * Storage: existing Supabase `media` bucket, path prefix `ops/packing-photos/`.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../database.types";

export const PACKING_PHOTO_BUCKET = "media";
export const PACKING_PHOTO_PATH_PREFIX = "ops/packing-photos";

type OpsSupabaseClient = SupabaseClient<Database>;

/**
 * Uploads a packing photo and returns its public URL for `ops_orders.packing_photo_ref`.
 * @returns Public URL string, or null on failure
 */
export async function uploadPackingPhoto(
  client: OpsSupabaseClient,
  file: File,
  orderCodeHint?: string
): Promise<string | null> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Packing photo must be an image file.");
  }

  const extensionMatch = /\.([a-zA-Z0-9]+)$/.exec(file.name);
  const extension =
    extensionMatch && extensionMatch[1] !== undefined
      ? extensionMatch[1].toLowerCase()
      : "jpg";

  const safeHint =
    orderCodeHint && orderCodeHint.trim().length > 0
      ? orderCodeHint.trim().toLowerCase()
      : "order";
  const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const filePath = `${PACKING_PHOTO_PATH_PREFIX}/${safeHint}-${unique}.${extension}`;

  const { error: uploadError } = await client.storage
    .from(PACKING_PHOTO_BUCKET)
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type,
    });

  if (uploadError) {
    console.error("Packing photo upload failed:", uploadError);
    return null;
  }

  const { data } = client.storage.from(PACKING_PHOTO_BUCKET).getPublicUrl(filePath);
  if (!data.publicUrl || data.publicUrl.trim().length === 0) {
    return null;
  }
  return data.publicUrl;
}
