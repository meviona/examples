// node server.mjs, then open http://localhost:3000/login
// Register http://localhost:3000/callback as a Redirect URI on the OAuth2 client.
import { createServer } from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { authorizeUrl, exchangeCode, startSignIn, userinfo } from "./oauth.mjs";

const client = {
  backendUrl: process.env.MEVIONA_BACKEND_URL, // https://your-backend.example
  clientId: process.env.OAUTH_CLIENT_ID,
  clientSecret: process.env.OAUTH_CLIENT_SECRET, // unset for a public client
};
const redirectUri = process.env.OAUTH_REDIRECT_URI ?? "http://localhost:3000/callback";
if (!client.backendUrl || !client.clientId) throw new Error("set MEVIONA_BACKEND_URL and OAUTH_CLIENT_ID");

// shortcut: in-memory sessions, lost on restart; use your framework's session store in production.
const sessions = new Map();
const sessionOf = (req) => sessions.get(/(?:^|;\s*)sid=([\w-]+)/.exec(req.headers.cookie ?? "")?.[1]);
const sameString = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  try {
    if (url.pathname === "/login") {
      const { state, codeVerifier, codeChallenge } = startSignIn();
      const sid = randomBytes(16).toString("base64url");
      sessions.set(sid, { state, codeVerifier });
      res.writeHead(302, {
        "set-cookie": `sid=${sid}; HttpOnly; SameSite=Lax; Path=/; Max-Age=600`,
        location: authorizeUrl({ ...client, redirectUri, scope: "profile email", state, codeChallenge }).toString(),
      });
      return res.end();
    }

    if (url.pathname === "/callback") {
      const session = sessionOf(req);
      const state = url.searchParams.get("state") ?? "";
      if (!session || !sameString(state, session.state)) {
        res.writeHead(400).end("state does not match");
        return;
      }
      if (url.searchParams.get("error")) {
        res.writeHead(403).end(`sign-in refused: ${url.searchParams.get("error")}`);
        return;
      }
      // A code works once and expires after 10 minutes; send the same redirect_uri again.
      const tokens = await exchangeCode(client, {
        code: url.searchParams.get("code") ?? "",
        redirectUri,
        codeVerifier: session.codeVerifier,
      });
      delete session.state;
      delete session.codeVerifier;
      session.tokens = tokens; // keep tokens server-side, never in localStorage
      const who = await userinfo(client.backendUrl, tokens.access_token);
      res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(who));
      return;
    }

    res.writeHead(404).end();
  } catch (error) {
    console.error(error);
    res.writeHead(502).end("sign-in failed");
  }
}).listen(Number(process.env.PORT ?? 3000));
