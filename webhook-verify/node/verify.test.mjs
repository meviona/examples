import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { verifyMevionaWebhook } from "./verify.mjs";

const v = JSON.parse(readFileSync(new URL("../test-vector.json", import.meta.url), "utf8"));

test("accepts the known vector", () => {
  assert.equal(verifyMevionaWebhook(v.secret, v.timestamp, v.signature, v.body, v.now), true);
});

test("rejects a changed body", () => {
  assert.equal(verifyMevionaWebhook(v.secret, v.timestamp, v.signature, v.body.replace("Canvas", "Linen"), v.now), false);
});

test("rejects the wrong secret", () => {
  assert.equal(verifyMevionaWebhook("other-secret", v.timestamp, v.signature, v.body, v.now), false);
});

test("rejects a changed timestamp", () => {
  assert.equal(verifyMevionaWebhook(v.secret, "1797672601", v.signature, v.body, v.now), false);
});

test("rejects a delivery outside the replay window", () => {
  assert.equal(verifyMevionaWebhook(v.secret, v.timestamp, v.signature, v.body, Number(v.timestamp) + 301), false);
  assert.equal(verifyMevionaWebhook(v.secret, v.timestamp, v.signature, v.body, Number(v.timestamp) - 301), false);
});

test("rejects missing or malformed headers", () => {
  assert.equal(verifyMevionaWebhook(v.secret, "", v.signature, v.body, v.now), false);
  assert.equal(verifyMevionaWebhook(v.secret, "abc", v.signature, v.body, v.now), false);
  assert.equal(verifyMevionaWebhook(v.secret, v.timestamp, undefined, v.body, v.now), false);
  assert.equal(verifyMevionaWebhook(v.secret, v.timestamp, v.signature.slice(7), v.body, v.now), false);
});
