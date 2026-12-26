# Meviona examples

[![tests](https://github.com/meviona/examples/actions/workflows/tests.yml/badge.svg)](https://github.com/meviona/examples/actions/workflows/tests.yml)

Meviona is a hosted platform with a ready-made admin that runs the backend of a business's website: products, orders, content, customers and their team. Developers build their own sites and apps on its APIs, and these are small, runnable examples of doing that.

| Example | What it shows | Guide |
| --- | --- | --- |
| [`webhook-verify/node`](webhook-verify/node) | Verify a signed webhook in Node.js (no dependencies) | [Verify Meviona webhook signatures](https://meviona.com/docs/verify-webhook-signatures) |
| [`webhook-verify/python`](webhook-verify/python) | Verify a signed webhook in Python (standard library) | [Verify Meviona webhook signatures](https://meviona.com/docs/verify-webhook-signatures) |
| [`webhook-verify/php`](webhook-verify/php) | Verify a signed webhook in PHP (no dependencies) | [Verify Meviona webhook signatures](https://meviona.com/docs/verify-webhook-signatures) |
| [`nextjs-revalidate`](nextjs-revalidate) | A Next.js App Router route that purges cache tags from webhook events | [Revalidate a Next.js cache](https://meviona.com/docs/revalidate-nextjs-cache) |
| [`storefront-graphql`](storefront-graphql) | List products from the storefront GraphQL API | [Build a storefront on the GraphQL storefront API](https://meviona.com/docs/build-a-storefront-graphql) |
| [`oauth2`](oauth2) | Sign people in with the authorization code flow and PKCE | [Connect an app with OAuth2](https://meviona.com/docs/connect-an-app-oauth2) |

None of the examples needs a package installed; the Next.js route drops into your own Next.js 16 app. Each folder's README says how to run it and its tests.

## Running the tests

```sh
(cd webhook-verify/node && node --test)
(cd webhook-verify/python && python3 -m unittest)
(cd webhook-verify/php && php test.php)
(cd nextjs-revalidate && npm test)        # Node.js 22.18 or later (TypeScript type stripping)
(cd storefront-graphql && node --test)
(cd oauth2 && node --test)
```

The three webhook examples and the Next.js route share one known signature in [`webhook-verify/test-vector.json`](webhook-verify/test-vector.json).

## License

[MIT](LICENSE). © Meviona
