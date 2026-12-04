/**
 * QR code data-URL generation for stickers (absolute tracking URLs).
 */

import QRCode from "qrcode";

/**
 * Renders a QR code as a PNG data URL suitable for sticker print/img tags.
 *
 * @param payload - Absolute URL or text encoded in the QR (tracking URL)
 * @param pixelSize - Module canvas size in px (thermal-friendly default 180)
 */
export async function buildQrDataUrl(
  payload: string,
  pixelSize: number = 180
): Promise<string> {
  const trimmed = payload.trim();
  if (trimmed.length === 0) {
    throw new Error("QR payload is required.");
  }
  if (pixelSize < 64 || pixelSize > 512) {
    throw new Error("pixelSize must be between 64 and 512.");
  }

  const dataUrl = await QRCode.toDataURL(trimmed, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: pixelSize,
    color: {
      dark: "#000000",
      light: "#FFFFFF",
    },
  });

  if (typeof dataUrl !== "string" || dataUrl.length === 0) {
    throw new Error("QR generation returned an empty data URL.");
  }

  return dataUrl;
}
