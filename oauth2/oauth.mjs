import { createHash, randomBytes } from "node:crypto";

/** A random state (32 characters; the backend requires at least 16) and a PKCE S256 pair. */
export function startSignIn() {
  const state = randomBytes(16).toString("hex");
  const codeVerifier = randomBytes(32).toString("base64url");
  return { state, codeVerifier, codeChallenge: challengeFor(codeVerifier) };
}

export function challengeFor(codeVerifier) {
  return createHash("sha256").update(codeVerifier).digest("base64url");
}

export function authorizeUrl({ backendUrl, clientId, redirectUri, scope, state, codeChallenge }) {
  const url = new URL("/oauth2/authorize/", backendUrl);
  url.search = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: redirectUri,
    scope,
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
  }).toString();
  return url;
}

/**
 * POST a form body (not JSON) to /oauth2/token/. A confidential client authenticates
 * with HTTP Basic; a public client (no secret) sends client_id in the body.
 */
export async function tokenRequest({ backendUrl, clientId, clientSecret }, params) {
  const headers = { "content-type": "application/x-www-form-urlencoded" };
  const form = new URLSearchParams(params);
  if (clientSecret) {
    const basic = `${encodeURIComponent(clientId)}:${encodeURIComponent(clientSecret)}`;
    headers.authorization = "Basic " + Buffer.from(basic).toString("base64");
  } else {
    form.set("client_id", clientId);
  }
  const res = await fetch(new URL("/oauth2/token/", backendUrl), { method: "POST", headers, body: form });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`token endpoint answered HTTP ${res.status}: ${json.error ?? "unknown error"}`);
  return json; // { access_token, token_type, expires_in, refresh_token, scope }
}

export const exchangeCode = (client, { code, redirectUri, codeVerifier }) =>
  tokenRequest(client, { grant_type: "authorization_code", code, redirect_uri: redirectUri, code_verifier: codeVerifier });

// Store the new refresh token every time: the old one stops working at once,
// and presenting a used one again revokes every token of the pair's lineage.
export const refresh = (client, refreshToken) =>
  tokenRequest(client, { grant_type: "refresh_token", refresh_token: refreshToken });

export async function userinfo(backendUrl, accessToken) {
  const res = await fetch(new URL("/oauth2/userinfo/", backendUrl), {
    headers: { authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(`userinfo answered HTTP ${res.status}`);
  return res.json(); // { sub, name?, email?, ... } depending on the granted scopes
}
