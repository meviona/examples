import { test } from "node:test";
import assert from "node:assert/strict";
import { authorizeUrl, challengeFor, exchangeCode, startSignIn } from "./oauth.mjs";

const backendUrl = "https://your-backend.example";

test("S256 challenge matches the RFC 7636 appendix B vector", () => {
  assert.equal(challengeFor("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"), "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
});

test("startSignIn makes a long enough state and a matching pair", () => {
  const { state, codeVerifier, codeChallenge } = startSignIn();
  assert.ok(state.length >= 16);
  assert.ok(codeVerifier.length >= 43);
  assert.equal(codeChallenge, challengeFor(codeVerifier));
});

test("authorize URL carries every parameter the backend reads", () => {
  const url = authorizeUrl({
    backendUrl, clientId: "client", redirectUri: "https://app.example.com/callback",
    scope: "profile email", state: "s".repeat(32), codeChallenge: "challenge",
  });
  assert.equal(url.origin + url.pathname, "https://your-backend.example/oauth2/authorize/");
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    response_type: "code", client_id: "client", redirect_uri: "https://app.example.com/callback",
    scope: "profile email", state: "s".repeat(32), code_challenge: "challenge", code_challenge_method: "S256",
  });
});

function captureFetch(status, json) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    return new Response(JSON.stringify(json), { status });
  };
  return calls;
}

test("a confidential client exchanges the code with HTTP Basic and a form body", async () => {
  const calls = captureFetch(200, { access_token: "a", refresh_token: "r" });
  await exchangeCode({ backendUrl, clientId: "client", clientSecret: "secret" },
    { code: "c", redirectUri: "https://app.example.com/callback", codeVerifier: "v" });
  const { url, init } = calls[0];
  assert.equal(url, "https://your-backend.example/oauth2/token/");
  assert.equal(init.headers["content-type"], "application/x-www-form-urlencoded");
  assert.equal(init.headers.authorization, "Basic " + Buffer.from("client:secret").toString("base64"));
  assert.deepEqual(Object.fromEntries(init.body), {
    grant_type: "authorization_code", code: "c", redirect_uri: "https://app.example.com/callback", code_verifier: "v",
  });
});

test("a public client sends client_id in the body and no Authorization", async () => {
  const calls = captureFetch(200, { access_token: "a" });
  await exchangeCode({ backendUrl, clientId: "client" }, { code: "c", redirectUri: "x", codeVerifier: "v" });
  assert.equal(calls[0].init.headers.authorization, undefined);
  assert.equal(calls[0].init.body.get("client_id"), "client");
});

test("a refused exchange throws with the OAuth2 error", async () => {
  captureFetch(400, { error: "invalid_grant" });
  await assert.rejects(
    exchangeCode({ backendUrl, clientId: "client" }, { code: "c", redirectUri: "x", codeVerifier: "v" }),
    /HTTP 400: invalid_grant/,
  );
});
