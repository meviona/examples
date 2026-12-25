// MEVIONA_STOREFRONT_GRAPHQL_URL = https://your-backend.example/graphql/storefront/
export async function storefront(query, variables = {}, accessToken) {
  const res = await fetch(process.env.MEVIONA_STOREFRONT_GRAPHQL_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`storefront answered HTTP ${res.status}`);
  const { data, errors } = await res.json();
  if (errors?.length) throw new Error(errors.map((e) => e.message).join("; "));
  return data;
}

export const PRODUCTS_QUERY = /* GraphQL */ `
  query Products($first: Int!, $after: String, $search: String) {
    products(first: $first, after: $after, filter: { search: $search, inStockOnly: true }) {
      totalCount
      pageInfo { hasNextPage endCursor }
      edges {
        node {
          id
          name
          slug
          thumbnail { url altText }
          priceRange { start { gross { subunits currency } } }
        }
      }
    }
  }
`;

/** Prices are whole numbers in the currency's smallest unit: 4990 EUR is 49.90 EUR. */
export function formatPrice({ subunits, currency }, locale = "en") {
  const format = new Intl.NumberFormat(locale, { style: "currency", currency });
  const digits = format.resolvedOptions().maximumFractionDigits;
  return format.format(subunits / 10 ** digits);
}
