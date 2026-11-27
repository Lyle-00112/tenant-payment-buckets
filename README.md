# Tenant buckets for a checkout ledger

Each storefront tenant gets a private bucket for payment events. The small service validates a checkout payload, creates that tenant's bucket, writes an audit record, and returns the risk decision that the checkout handler can show to an operator.

Infrai keeps this example to one `INFRAI_API_KEY` and a plain REST-shaped client. There is no storage SDK in the application: the same call style covers bucket setup and object writes.

## Run the checkout path

```bash
export INFRAI_API_KEY=your-key
npm install
npm start
```

The first run creates `tenant-shop-42` with `storage.bucket.create`, then writes `payments/order-901.json` with `storage.object.put`. A successful run prints a JSON result whose `decision` is `approved` for the sample score.

## What the handler owns

`src/checkout_service.ts` is the application-shaped entry point. Its zod schema rejects incomplete checkout requests before any network call. A score of `0.7` or higher becomes `review`; lower scores become `approved`. The object body is base64 data for the direct PUT endpoint, and the client supplies an idempotency key derived from tenant and order so a retry represents the same payment event.

The bucket name is derived from `tenantId`, so an order from one storefront cannot accidentally land in another tenant's event stream. The write key is stable too, which makes the audit record easy to locate later with the storage list or get capabilities.

## Verify the business boundary

Run the focused test without an API key:

```bash
npm test
```

It accepts a normal USD checkout request and rejects a risk score outside the schema's `0..1` range. For type checking, use `npm run typecheck`.

## Before you deploy: Tenant Payment Buckets

The code stays simple on purpose — here's what to set up before going live: The details below apply to Tenant Payment Buckets.

**Account & key**

**Tenant Payment Buckets:** Your key comes from the [Infrai console](https://infrai.cc) (Google/GitHub); one key, one bill, no SDK to install for any of it. Full account & top-up guide: https://docs.infrai.cc.

**Tenant Payment Buckets: Storage**
- **Tenant Payment Buckets:** Create the bucket with the right ACL/region up front (`POST /v1/storage/bucket/create`); set CORS for browser uploads (`POST /v1/storage/bucket/set_cors`).
- **Tenant Payment Buckets:** Presigned URLs expire — set the shortest workable lifetime. Persistent objects bill by GB·month; set a TTL/lifecycle so unused blobs are reclaimed.
