// Receives PayChangu webhooks.
// The payload is only used to find the charge. The real status is always
// fetched from PayChangu, so a forged webhook cannot mark anything as paid.
//
// Secrets: PAYCHANGU_SECRET_KEY, PAYCHANGU_WEBHOOK_SECRET
// This function must be deployed without JWT verification (see config.toml).

import { serviceClient } from "../_shared/auth.ts";
import { isValidWebhookSignature } from "../_shared/paychangu.ts";
import { type PaymentRow, syncPayment } from "../_shared/payments.ts";

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method !== "POST") return reply({ ok: false }, 405);

  const rawBody = await req.text();

  if (!(await isValidWebhookSignature(rawBody, req.headers.get("Signature")))) {
    return reply({ ok: false, error: "Invalid signature" }, 401);
  }

  try {
    const payload = JSON.parse(rawBody);
    const chargeId =
      payload?.charge_id ?? payload?.data?.charge_id ?? payload?.tx_ref ?? null;

    if (typeof chargeId !== "string" || !chargeId) {
      return reply({ ok: true, ignored: true });
    }

    const admin = serviceClient();
    const { data: payment } = await admin
      .from("payments")
      .select("*")
      .eq("transaction_id", chargeId)
      .maybeSingle();

    // Unknown charges are acknowledged so PayChangu does not keep retrying.
    if (!payment) return reply({ ok: true, ignored: true });

    const status = await syncPayment(admin, payment as PaymentRow);
    return reply({ ok: true, status });
  } catch (err) {
    console.error("paychangu-webhook error:", err);
    return reply({ ok: false }, 500);
  }
});
