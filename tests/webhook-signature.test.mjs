import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";

globalThis.Deno = {
  env: { get: (key) => ({ PAYCHANGU_WEBHOOK_SECRET: "whsec_test" })[key] },
};

const { isValidWebhookSignature } = await import(
  "../supabase/functions/_shared/paychangu.ts"
);

const body = JSON.stringify({ charge_id: "BF-123", status: "success" });
const sign = (payload) =>
  createHmac("sha256", "whsec_test").update(payload).digest("hex");

test("accepts a correct signature", async () => {
  assert.equal(await isValidWebhookSignature(body, sign(body)), true);
});

test("is not case sensitive about the hex", async () => {
  assert.equal(
    await isValidWebhookSignature(body, sign(body).toUpperCase()),
    true
  );
});

test("rejects a tampered body", async () => {
  assert.equal(await isValidWebhookSignature(body + " ", sign(body)), false);
});

test("rejects wrong or missing signatures", async () => {
  assert.equal(await isValidWebhookSignature(body, "deadbeef"), false);
  assert.equal(await isValidWebhookSignature(body, null), false);
});
