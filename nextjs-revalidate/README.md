# Revalidate a Next.js cache from Meviona events

Guide: [Revalidate a Next.js cache from Meviona events](https://meviona.com/docs/revalidate-nextjs-cache)

Cache every storefront read for an hour, tagged, and purge only the tags a change touches when the backend sends a signed webhook.

| File | What it is |
| --- | --- |
| [`lib/storefront.ts`](lib/storefront.ts) | A storefront read with `next: { revalidate: 3600, tags }` |
| [`lib/meviona-webhook.ts`](lib/meviona-webhook.ts) | Signature check (five-minute replay window, constant-time compare) and the event → tag map |
| [`app/api/revalidate/route.ts`](app/api/revalidate/route.ts) | The route handler: fails closed without a secret, refuses bodies over 64 KB, calls `revalidateTag(tag, { expire: 0 })` |
| [`lib/meviona-webhook.test.ts`](lib/meviona-webhook.test.ts) | Tests, run with `npm test` (Node.js 22.18+, no install needed) |

## Use it

1. Copy `app/api/revalidate/route.ts`, `lib/meviona-webhook.ts` and `lib/storefront.ts` into your Next.js 16 App Router project.
2. Set `MEVIONA_STOREFRONT_GRAPHQL_URL` (`https://your-backend.example/graphql/storefront/`) and `MEVIONA_REVALIDATE_SECRET`.
3. In the admin, create a webhook under **Webhooks → Webhooks** with the target `https://your-site.example/api/revalidate`, subscribe it to `product_created`, `product_updated`, `product_published` and `product_deleted` (plus any events your own backend registers), and set its signing secret as `MEVIONA_REVALIDATE_SECRET`.
4. Change a product in the admin and open **Webhooks → Webhook Deliveries**: a `200` whose body lists the revalidated tags means the purge happened; a `401` means the secret doesn't match or the site's clock is off by more than five minutes.

The event type comes from the `X-Meviona-Event` header. `content_post_changed` is an example of an event a backend project registers itself (pages and blog posts send no events by themselves); its payload is `{ event, kind, slug, previousSlug }`, and `previousSlug` makes a renamed post purge its old address too.
