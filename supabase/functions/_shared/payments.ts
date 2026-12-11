// Pricing, status syncing and fulfilment for payments.
// Everything here runs with the service role. The browser never decides a
// price, a payment status, or whether a membership or booking is created.

import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { verifyCharge } from "./paychangu.ts";

export type PaymentType = "membership" | "class_booking" | "trainer_session";

export const isPaymentType = (value: unknown): value is PaymentType =>
  value === "membership" ||
  value === "class_booking" ||
  value === "trainer_session";

export type PaymentRow = {
  id: string;
  user_id: string;
  amount: number | string;
  payment_type: PaymentType;
  item_id: string;
  status: string;
  transaction_id: string;
  created_at?: string;
};

const MEMBERSHIP_DAYS = 30;
const PENDING_TIMEOUT_MS = 10 * 60 * 1000;

const priceFromEnv = (name: string, fallback: number) => {
  const value = Number(Deno.env.get(name));
  return Number.isFinite(value) && value > 0 ? value : fallback;
};

/** Looks up what the item really costs. Returns null if the item is unknown. */
export async function priceFor(
  admin: SupabaseClient,
  type: PaymentType,
  itemId: string,
): Promise<number | null> {
  if (type === "membership") {
    const { data } = await admin
      .from("membership_plans")
      .select("price")
      .eq("id", itemId)
      .maybeSingle();
    const price = Number(data?.price);
    return Number.isFinite(price) && price > 0 ? price : null;
  }

  const table = type === "class_booking" ? "classes" : "trainers";
  const { data } = await admin
    .from(table)
    .select("id")
    .eq("id", itemId)
    .maybeSingle();
  if (!data) return null;

  return type === "class_booking"
    ? priceFromEnv("CLASS_BOOKING_PRICE", 15000)
    : priceFromEnv("TRAINER_SESSION_PRICE", 25000);
}

const today = () => new Date().toISOString().split("T")[0];

/** Creates the membership or booking for a completed payment, once. */
export async function ensureFulfilled(
  admin: SupabaseClient,
  payment: PaymentRow,
): Promise<void> {
  if (payment.payment_type === "membership") {
    const { data: existing } = await admin
      .from("user_memberships")
      .select("id")
      .eq("payment_id", payment.id)
      .limit(1);
    if (existing && existing.length > 0) return;

    const end = new Date();
    end.setDate(end.getDate() + MEMBERSHIP_DAYS);

    const { error } = await admin.from("user_memberships").insert({
      user_id: payment.user_id,
      plan_id: payment.item_id,
      start_date: today(),
      end_date: end.toISOString().split("T")[0],
      status: "active",
      payment_id: payment.id,
    });
    if (error) throw error;
    return;
  }

  if (payment.payment_type === "class_booking") {
    const { data: existing } = await admin
      .from("class_bookings")
      .select("id")
      .eq("payment_id", payment.id)
      .limit(1);
    if (existing && existing.length > 0) return;

    const { error } = await admin.from("class_bookings").insert({
      user_id: payment.user_id,
      class_id: payment.item_id,
      booking_date: today(),
      booking_time: "10:00:00",
      payment_id: payment.id,
    });
    if (error) throw error;
    return;
  }

  const { data: existing } = await admin
    .from("trainer_sessions")
    .select("id")
    .eq("payment_id", payment.id)
    .limit(1);
  if (existing && existing.length > 0) return;

  const { error } = await admin.from("trainer_sessions").insert({
    user_id: payment.user_id,
    trainer_id: payment.item_id,
    session_date: today(),
    session_time: "14:00:00",
    notes: "Initial consultation",
    payment_id: payment.id,
  });
  if (error) throw error;
}

export type PaymentState = "completed" | "failed" | "pending";

/**
 * Brings a payment up to date with what PayChangu says, then fulfils it if
 * it was paid. Safe to call repeatedly and from several places at once.
 */
export async function syncPayment(
  admin: SupabaseClient,
  payment: PaymentRow,
): Promise<PaymentState> {
  if (payment.status === "completed") {
    await ensureFulfilled(admin, payment);
    return "completed";
  }

  const charge = await verifyCharge(payment.transaction_id);

  if (charge.state === "success") {
    if (charge.amount !== null && charge.amount !== Number(payment.amount)) {
      console.error(
        "Amount mismatch for payment",
        payment.id,
        "expected",
        payment.amount,
        "received",
        charge.amount,
      );
      await admin
        .from("payments")
        .update({ status: "failed" })
        .eq("id", payment.id)
        .neq("status", "completed");
      return "failed";
    }

    await admin
      .from("payments")
      .update({ status: "completed" })
      .eq("id", payment.id)
      .neq("status", "completed");

    await ensureFulfilled(admin, { ...payment, status: "completed" });
    return "completed";
  }

  const age = payment.created_at
    ? Date.now() - new Date(payment.created_at).getTime()
    : 0;

  if (charge.state === "failed" || age > PENDING_TIMEOUT_MS) {
    await admin
      .from("payments")
      .update({ status: "failed" })
      .eq("id", payment.id)
      .eq("status", "pending");
    return "failed";
  }

  return "pending";
}
