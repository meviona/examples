// node list-products.mjs [search]
// Pages through every in-stock product, passing pageInfo.endCursor as `after`.
import { PRODUCTS_QUERY, formatPrice, storefront } from "./storefront.mjs";

if (!process.env.MEVIONA_STOREFRONT_GRAPHQL_URL) {
  console.error("set MEVIONA_STOREFRONT_GRAPHQL_URL, e.g. https://your-backend.example/graphql/storefront/");
  process.exit(1);
}

let after = null;
do {
  const { products } = await storefront(PRODUCTS_QUERY, { first: 24, after, search: process.argv[2] ?? null });
  for (const { node } of products.edges) {
    const price = node.priceRange?.start?.gross;
    console.log(`${node.name}  /products/${node.slug}  ${price ? formatPrice(price) : "-"}`);
  }
  after = products.pageInfo.hasNextPage ? products.pageInfo.endCursor : null;
} while (after);
