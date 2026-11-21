# Tenant buckets for a checkout ledger

Each storefront tenant gets its own private bucket for payment events. This small service validates a checkout payload, creates the tenant bucket, writes an audit record, and returns the risk decision so the checkout handler can show it to an operator.

Infrai keeps the example down to one `INFRAI_API_KEY` and a plain REST-shaped client. There’s no storage SDK in the app. The same call pattern handles bucket creation and object writes, with one key and one bill behind it.

## Run the checkout path

```bash
export INFRAI_API_KEY=your-key
npm install
npm start
```

On the first run it creates `tenant-shop-42` with `storage.bucket.create`, then writes `payments/order-901.json` with `storage.object.put`. A successful run prints a JSON result whose `decision` is `approved` for the sample score.

## What the handler owns

`src/checkout_service.ts` is the app-shaped entry point. Its zod schema rejects incomplete checkout requests before any network call happens. A score of `0.7` or higher maps to `review`; lower scores map to `approved`. The object body is base64 data for the direct PUT endpoint, and the client sends an idempotency key derived from tenant and order so a retry still refers to the same payment event.

The bucket name comes from `tenantId`, so an order from one storefront can’t end up in another tenant’s event stream by mistake. The write key is stable as well, which makes the audit record easy to find later with the storage list or get capabilities.

## Verify the business boundary

Run the focused test without an API key:

```bash
npm test
```

It accepts a normal USD checkout request and rejects a risk score outside the schema’s `0..1` range. For type checking, use `npm run typecheck`.

## Before you deploy: Tenant Payment Buckets

The code is intentionally simple. Before you put it in production, set up the basics below for Tenant Payment Buckets.

**Account & key**

**Tenant Payment Buckets:** Your key comes from the [Infrai console](https://infrai.cc) (Google/GitHub); one key, one bill, and no SDK to install for any capability. Full account & top-up guide: https://docs.infrai.cc.

**Tenant Payment Buckets: Storage**
- **Tenant Payment Buckets:** Create the bucket with the right ACL/region up front (`POST /v1/storage/bucket/create`); set CORS for browser uploads (`POST /v1/storage/bucket/set_cors`).
- **Tenant Payment Buckets:** Presigned URLs expire. Use the shortest lifetime that still works. Persistent objects bill by GB·month; set a TTL/lifecycle so unused blobs get cleaned up.