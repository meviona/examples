import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { tagsFor, verified } from "./meviona-webhook.ts";

const v = JSON.parse(readFileSync(new URL("../../webhook-verify/test-vector.json", import.meta.url), "utf8"));

test("verifies the shared vector and refuses tampering and replays", () => {
  assert.equal(verified(v.secret, v.timestamp, v.signature, v.body, v.now), true);
  assert.equal(verified(v.secret, v.timestamp, v.signature, v.body + " ", v.now), false);
  assert.equal(verified("other-secret", v.timestamp, v.signature, v.body, v.now), false);
  assert.equal(verified(v.secret, v.timestamp, v.signature, v.body, Number(v.timestamp) + 301), false);
  assert.equal(verified(v.secret, "", v.signature, v.body, v.now), false);
});

test("maps product events to the list and the product tag", () => {
  assert.deepEqual(tagsFor("product_updated", JSON.parse(v.body)), ["products", "product:canvas-tote"]);
  assert.deepEqual(tagsFor("product_deleted", {}), ["products"]);
});

test("maps a renamed post to the list, the new and the old slug", () => {
  const payload = { event: "content_post_changed", kind: "post", slug: "new-slug", previousSlug: "old-slug" };
  assert.deepEqual(tagsFor("content_post_changed", payload), ["blog:list", "blog:post:new-slug", "blog:post:old-slug"]);
  assert.deepEqual(tagsFor("content_post_changed", { slug: "a", previousSlug: null }), ["blog:list", "blog:post:a"]);
});

test("ignores unknown events", () => {
  assert.deepEqual(tagsFor("order_paid", {}), []);
});
