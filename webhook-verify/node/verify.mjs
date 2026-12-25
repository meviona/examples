import { createHmac, timingSafeEqual } from "node:crypto";

export const TOLERANCE_SECONDS = 300;

/**
 * Check a Meviona webhook delivery.
 * X-Meviona-Signature is "sha256=" + hex HMAC-SHA256 of `${timestamp}.${rawBody}`,
 * keyed with the signing secret. X-Meviona-Timestamp is Unix seconds.
 */
export function verifyMevionaWebhook(secret, timestamp, signature, body, now = Date.now() / 1000) {
  if (!secret || !/^\d+$/.test(timestamp ?? "")) return false;
  if (Math.abs(now - Number(timestamp)) > TOLERANCE_SECONDS) return false;
  const expected = "sha256=" + createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature ?? "");
  return a.length === b.length && timingSafeEqual(a, b);
}
