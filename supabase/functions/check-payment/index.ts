// Lets the logged in user check one of their own payments.
// The status comes from PayChangu, never from the browser.

import { json, preflight } from "../_shared/http.ts";
import { getUser, serviceClient } from "../_shared/auth.ts";
import { type PaymentRow, syncPayment } from "../_shared/payments.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return preflight();
  if (req.method !== "POST") {
    return json({ success: false, error: "Method not allowed" }, 405);
  }

  try {
    const user = await getUser(req);
    if (!user) return json({ success: false, error: "Please log in" }, 401);

    const { paymentId } = await req.json();
    if (typeof paymentId !== "string" || !paymentId) {
      return json({ success: false, error: "Invalid request" }, 400);
    }

    const admin = serviceClient();
    const { data: payment } = await admin
      .from("payments")
      .select("*")
      .eq("id", paymentId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!payment) {
      return json({ success: false, error: "Payment not found" }, 404);
    }

    const status = await syncPayment(admin, payment as PaymentRow);
    return json({ success: true, status });
  } catch (err) {
    console.error("check-payment error:", err);
    return json({ success: false, error: "Unexpected error" }, 500);
  }
});
