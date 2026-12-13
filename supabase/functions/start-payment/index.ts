// Starts a mobile money charge for the logged in user.
// The price is looked up here, so the browser cannot choose what it pays.
//
// Secrets: PAYCHANGU_SECRET_KEY
// Optional: CLASS_BOOKING_PRICE, TRAINER_SESSION_PRICE (MWK)

import { json, preflight } from "../_shared/http.ts";
import { getUser, serviceClient } from "../_shared/auth.ts";
import { isOperator, normalisePhone } from "../_shared/phone.ts";
import { initiateCharge } from "../_shared/paychangu.ts";
import { isPaymentType, priceFor } from "../_shared/payments.ts";

const RECENT_PENDING_WINDOW_MS = 60 * 1000;

const newChargeId = () =>
  `BF-${crypto.randomUUID().replace(/-/g, "").slice(0, 16).toUpperCase()}`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return preflight();
  if (req.method !== "POST") {
    return json({ success: false, error: "Method not allowed" }, 405);
  }

  try {
    const user = await getUser(req);
    if (!user) return json({ success: false, error: "Please log in" }, 401);

    const { type, itemId, operator, phone } = await req.json();

    if (!isPaymentType(type) || typeof itemId !== "string" || !itemId) {
      return json({ success: false, error: "Invalid payment request" }, 400);
    }
    if (!isOperator(operator) || typeof phone !== "string") {
      return json({ success: false, error: "Invalid operator or phone" }, 400);
    }

    const mobile = normalisePhone(phone, operator);
    if (!mobile) {
      return json(
        {
          success: false,
          error: `That number is not a valid ${
            operator === "airtel" ? "Airtel Money" : "TNM Mpamba"
          } number`,
        },
        400,
      );
    }

    const admin = serviceClient();

    if (type === "membership") {
      const today = new Date().toISOString().split("T")[0];
      const { data: current } = await admin
        .from("user_memberships")
        .select("id")
        .eq("user_id", user.id)
        .eq("status", "active")
        .gte("end_date", today)
        .limit(1);
      if (current && current.length > 0) {
        return json(
          { success: false, error: "You already have an active membership" },
          409,
        );
      }
    }

    const amount = await priceFor(admin, type, itemId);
    if (amount === null) {
      return json({ success: false, error: "Item not found" }, 404);
    }

    // Avoid sending several prompts to the same phone in a row.
    const since = new Date(Date.now() - RECENT_PENDING_WINDOW_MS).toISOString();
    const { data: recent } = await admin
      .from("payments")
      .select("id")
      .eq("user_id", user.id)
      .eq("status", "pending")
      .gte("created_at", since)
      .limit(1);
    if (recent && recent.length > 0) {
      return json(
        {
          success: false,
          error: "A payment is already in progress. Please wait a minute.",
        },
        429,
      );
    }

    const chargeId = newChargeId();

    const { data: payment, error: insertError } = await admin
      .from("payments")
      .insert({
        user_id: user.id,
        amount,
        payment_method: "mobile_money",
        payment_type: type,
        item_id: itemId,
        status: "pending",
        transaction_id: chargeId,
        phone_number: mobile,
      })
      .select("id")
      .single();
    if (insertError || !payment) throw insertError ?? new Error("Insert failed");

    try {
      await initiateCharge({
        chargeId,
        amount,
        mobile,
        operator,
        email: user.email ?? undefined,
      });
    } catch (err) {
      await admin.from("payments").update({ status: "failed" }).eq("id", payment.id);
      return json(
        { success: false, error: (err as Error).message || "Payment failed" },
        502,
      );
    }

    return json({ success: true, paymentId: payment.id, amount });
  } catch (err) {
    console.error("start-payment error:", err);
    return json({ success: false, error: "Unexpected error" }, 500);
  }
});
