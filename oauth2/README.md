# Connect an app with OAuth2: authorization code + PKCE

Guide: [Connect an app with OAuth2](https://meviona.com/docs/connect-an-app-oauth2)

A Meviona backend with the OAuth2 module is an authorization server. This skeleton signs a person in to your app with the `authorization_code` grant and PKCE (`S256`), then reads who they are from `userinfo/`.

- [`oauth.mjs`](oauth.mjs): state and PKCE pair, the authorize URL, the token request (a form body, never JSON; HTTP Basic for a confidential client, `client_id` in the body for a public one), refresh and userinfo
- [`server.mjs`](server.mjs): `/login` saves state and verifier in a session and redirects to `/oauth2/authorize/`; `/callback` checks the state, exchanges the code and calls `/oauth2/userinfo/`
- [`oauth.test.mjs`](oauth.test.mjs): tests, including the RFC 7636 PKCE vector

```sh
MEVIONA_BACKEND_URL=https://your-backend.example \
OAUTH_CLIENT_ID=... OAUTH_CLIENT_SECRET=... \
node server.mjs            # then open http://localhost:3000/login
node --test
```

Leave `OAUTH_CLIENT_SECRET` unset for a public client. Node.js 18 or later, no dependencies.

## Register the client

In the admin, open **SSO & OAuth → OAuth2 Clients** and create a client with:

- **Client Type**: confidential for a server that keeps a secret, public for a browser or mobile app (PKCE required)
- **Redirect URIs**: `http://localhost:3000/callback`, exactly as the app sends it
- **Grant Types**: `authorization_code` and `refresh_token`
- **Allowed Scopes**: `profile` (adds the name to `userinfo`) and `email` (adds the email address)

## Things to know

- The authorize endpoint draws no page. A `GET` answers JSON (client name, scope, state) for a consent screen, and the consent screen approves with a `POST` to the same address plus `approved=true`. The backend then redirects to your `redirect_uri` with `code` and `state`, or with `error=access_denied`.
- A code works once and expires after 10 minutes.
- Store the new refresh token on every refresh: the old one stops working at once, and presenting a used one again revokes every token of that client for that person.
- The storefront GraphQL API accepts a person's token that carries the `storefront` scope, as that person's session (queries yes; mutations are refused unless allowed). The admin GraphQL API doesn't take OAuth2 tokens.
