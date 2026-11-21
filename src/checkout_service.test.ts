import assert from "node:assert/strict";
import { paymentRequest } from "./checkout_service.js";

const accepted = paymentRequest.parse({ tenantId: "shop-1", orderId: "o-1", amountCents: 500, currency: "USD", riskScore: 0.2 });
assert.equal(accepted.riskScore < 0.7, true);
assert.throws(() => paymentRequest.parse({ tenantId: "shop-1", orderId: "o-2", amountCents: 500, currency: "USD", riskScore: 1.2 }));
console.log("payment request boundary checks passed");
