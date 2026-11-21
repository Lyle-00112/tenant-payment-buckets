import { z } from "zod";
import { infrai } from "./infrai.js";

export const paymentRequest = z.object({
  tenantId: z.string().min(1), orderId: z.string().min(1), amountCents: z.number().int().positive(),
  currency: z.string().length(3), riskScore: z.number().min(0).max(1)
});
export type PaymentRequest = z.infer<typeof paymentRequest>;
const bucketFor = (tenantId: string) => `tenant-${tenantId}`;
const eventKey = (orderId: string) => `payments/${orderId}.json`;

export async function recordPayment(input: unknown) {
  const payment = paymentRequest.parse(input);
  const bucket = bucketFor(payment.tenantId);
  await infrai.storage.bucket.create({ name: bucket });
  const decision = payment.riskScore >= 0.7 ? "review" : "approved";
  const event = { ...payment, decision, recordedAt: new Date().toISOString() };
  await infrai.storage.object.put(bucket, eventKey(payment.orderId), {
    data_base64: Buffer.from(JSON.stringify(event)).toString("base64"),
    content_type: "application/json",
    idempotency_key: `payment-${payment.tenantId}-${payment.orderId}`
  });
  return { tenantId: payment.tenantId, orderId: payment.orderId, decision, bucket };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const sample = { tenantId: "shop-42", orderId: "order-901", amountCents: 12900, currency: "USD", riskScore: 0.18 };
  recordPayment(sample).then(result => console.log(JSON.stringify(result, null, 2))).catch(error => { console.error(error.message); process.exitCode = 1; });
}
