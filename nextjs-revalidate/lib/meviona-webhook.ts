import { createHmac, timingSafeEqual } from "node:crypto";

export const REPLAY_WINDOW_SECONDS = 300;

/** "sha256=" + hex HMAC-SHA256 of `${timestamp}.${rawBody}`, inside a five-minute window. */
export function verified(
  secret: string,
  timestamp: string,
  signature: string,
  body: string,
  now: number = Date.now() / 1000,
): boolean {
  if (!/^\d+$/.test(timestamp)) return false;
  if (Math.abs(now - Number(timestamp)) > REPLAY_WINDOW_SECONDS) return false;
  const expected = "sha256=" + createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Cache tags a change touches. Keep tag names here, imported by both the reads and the route. */
export function tagsFor(eventType: string, payload: any): string[] {
  switch (eventType) {
    case "product_created":
    case "product_updated":
    case "product_published":
    case "product_deleted": {
      const slug = payload?.data?.slug;
      return typeof slug === "string" && slug ? ["products", `product:${slug}`] : ["products"];
    }
    // A custom event your own backend sends with { event, kind, slug, previousSlug }.
    case "content_post_changed": {
      const slugs = [payload?.slug, payload?.previousSlug].filter((s) => typeof s === "string" && s);
      return ["blog:list", ...slugs.map((slug: string) => `blog:post:${slug}`)];
    }
    default:
      return [];
  }
}
