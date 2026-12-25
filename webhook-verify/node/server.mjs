// A dependency-free receiver: node server.mjs, then point a Meviona webhook at
// https://your-site.example/webhooks/meviona (through a tunnel or proxy).
import { createServer } from "node:http";
import { verifyMevionaWebhook } from "./verify.mjs";

const secret = process.env.MEVIONA_WEBHOOK_SECRET;
if (!secret) throw new Error("set MEVIONA_WEBHOOK_SECRET");
const MAX_BODY_BYTES = 1024 * 1024;
// shortcut: in-memory, lost on restart and not shared between processes; use a database or Redis in production.
const handled = new Set();

createServer(async (req, res) => {
  if (req.method !== "POST" || req.url !== "/webhooks/meviona") {
    res.writeHead(404).end();
    return;
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      res.writeHead(413).end();
      return;
    }
    chunks.push(chunk);
  }
  // Verify the raw bytes: re-serialising parsed JSON changes them.
  const body = Buffer.concat(chunks).toString("utf8");
  const ok = verifyMevionaWebhook(
    secret,
    req.headers["x-meviona-timestamp"],
    req.headers["x-meviona-signature"],
    body,
  );
  if (!ok) {
    res.writeHead(401).end("invalid signature");
    return;
  }
  // Deliveries are at least once; every retry carries the same id.
  const deliveryId = req.headers["x-meviona-delivery"];
  if (!handled.has(deliveryId)) {
    handled.add(deliveryId);
    const event = JSON.parse(body);
    console.log(`received ${req.headers["x-meviona-event"]}`, event.data);
  }
  // Answer within 10 seconds; do slow work after responding.
  res.writeHead(204).end();
}).listen(Number(process.env.PORT ?? 3000));
