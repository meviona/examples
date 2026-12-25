import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { PRODUCTS_QUERY, formatPrice, storefront } from "./storefront.mjs";

const URL_ = "https://your-backend.example/graphql/storefront/";
let calls;
const answer = (status, json) => {
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(json), { status });
  };
};

beforeEach(() => {
  calls = [];
  process.env.MEVIONA_STOREFRONT_GRAPHQL_URL = URL_;
});

test("POSTs the query and variables as JSON and returns data", async () => {
  answer(200, { data: { products: { totalCount: 0, pageInfo: { hasNextPage: false, endCursor: null }, edges: [] } } });
  const data = await storefront(PRODUCTS_QUERY, { first: 24 });
  assert.equal(data.products.totalCount, 0);
  assert.equal(calls[0].url, URL_);
  assert.equal(calls[0].init.method, "POST");
  assert.equal(calls[0].init.headers["content-type"], "application/json");
  assert.equal(calls[0].init.headers.authorization, undefined);
  assert.deepEqual(JSON.parse(calls[0].init.body), { query: PRODUCTS_QUERY, variables: { first: 24 } });
});

test("sends a customer's access token as a bearer", async () => {
  answer(200, { data: {} });
  await storefront("{ me { email } }", {}, "access-token");
  assert.equal(calls[0].init.headers.authorization, "Bearer access-token");
});

test("throws on GraphQL errors and on HTTP errors", async () => {
  answer(200, { data: null, errors: [{ message: "a" }, { message: "b" }] });
  await assert.rejects(storefront(PRODUCTS_QUERY), /a; b/);
  answer(502, {});
  await assert.rejects(storefront(PRODUCTS_QUERY), /HTTP 502/);
});

test("formats subunits in the currency's smallest unit", () => {
  assert.equal(formatPrice({ subunits: 4990, currency: "EUR" }), "€49.90");
  assert.equal(formatPrice({ subunits: 500, currency: "JPY" }), "¥500");
});
