# Storefront GraphQL: list products

Guide: [Build a storefront on the GraphQL storefront API](https://meviona.com/docs/build-a-storefront-graphql)

Every Meviona backend serves a public storefront API at `/graphql/storefront/`. Each call is a `POST` with a JSON body holding `query` and `variables`; the catalog and the cart need no key.

- [`storefront.mjs`](storefront.mjs): the `storefront()` fetch helper (adds `Authorization: Bearer <token>` for a signed-in customer's calls, throws on GraphQL errors), the guide's `Products` query and a price formatter
- [`list-products.mjs`](list-products.mjs): pages through in-stock products, passing `pageInfo.endCursor` as `after`
- [`storefront.test.mjs`](storefront.test.mjs): tests with a stubbed `fetch`

```sh
MEVIONA_STOREFRONT_GRAPHQL_URL=https://your-backend.example/graphql/storefront/ node list-products.mjs tote
node --test
```

Node.js 18 or later, no dependencies.

Prices are whole numbers in the currency's smallest unit: `subunits: 4990` with `currency: "EUR"` is 49.90 EUR. `formatPrice` reads the currency's number of decimals from `Intl.NumberFormat`, so a currency without decimals is not divided.

The guide continues with a product page, the cart (`checkoutCreate`), checkout and customer sign-in.
