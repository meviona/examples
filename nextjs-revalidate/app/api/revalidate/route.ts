import { revalidateTag } from "next/cache";
import { tagsFor, verified } from "../../../lib/meviona-webhook";

// Content events are tiny; anything larger is not one of ours.
const MAX_BODY_BYTES = 64 * 1024;

export async function POST(request: Request) {
  const secret = process.env.MEVIONA_REVALIDATE_SECRET;
  // Fail closed: an open purge endpoint lets anyone empty your cache.
  if (!secret) return Response.json({ ok: false }, { status: 503 });

  const body = await request.text();
  if (Buffer.byteLength(body) > MAX_BODY_BYTES) {
    return Response.json({ ok: false, error: "payload too large" }, { status: 413 });
  }
  const timestamp = request.headers.get("x-meviona-timestamp") ?? "";
  const signature = request.headers.get("x-meviona-signature") ?? "";
  if (!verified(secret, timestamp, signature, body)) {
    return Response.json({ ok: false, error: "invalid signature" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    return Response.json({ ok: false, error: "not JSON" }, { status: 422 });
  }

  const tags = tagsFor(request.headers.get("x-meviona-event") ?? "", payload);
  // expire: 0 expires now, so the first visit after a save renders fresh data.
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
  return Response.json({ ok: true, revalidated: tags });
}
