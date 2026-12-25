// Every read is tagged; the revalidate route purges exactly the tags a change touches.
export async function storefrontQuery<T>(
  query: string,
  variables: Record<string, unknown>,
  tags: string[],
): Promise<T> {
  const res = await fetch(process.env.MEVIONA_STOREFRONT_GRAPHQL_URL!, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ query, variables }),
    next: { revalidate: 3600, tags: ["content", ...tags] },
  });
  if (!res.ok) throw new Error(`storefront answered HTTP ${res.status}`);
  return (await res.json()).data as T;
}

// The product page: storefrontQuery(PRODUCT_QUERY, { slug }, [`product:${slug}`])
// The catalog:      storefrontQuery(PRODUCTS_QUERY, { first: 24 }, ["products"])
