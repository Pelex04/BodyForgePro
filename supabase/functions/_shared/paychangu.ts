// Thin client for the PayChangu direct charge (mobile money) API.
// Secret: PAYCHANGU_SECRET_KEY
// Optional overrides: PAYCHANGU_AIRTEL_REF_ID, PAYCHANGU_TNM_REF_ID

import type { Operator } from "./phone.ts";

const BASE_URL = "https://api.paychangu.com";

function headers() {
  const key = Deno.env.get("PAYCHANGU_SECRET_KEY");
  if (!key) throw new Error("PAYCHANGU_SECRET_KEY is not configured");
  return {
    Accept: "application/json",
    "Content-Type": "application/json",
    Authorization: `Bearer ${key}`,
  };
}

const operatorCache = new Map<Operator, string>();

export async function getOperatorRefId(operator: Operator): Promise<string> {
  const override = Deno.env.get(
    operator === "airtel" ? "PAYCHANGU_AIRTEL_REF_ID" : "PAYCHANGU_TNM_REF_ID",
  );
  if (override) return override;

  const cached = operatorCache.get(operator);
  if (cached) return cached;

  const res = await fetch(`${BASE_URL}/mobile-money`, { headers: headers() });
  const body = await res.json().catch(() => null);
  if (!res.ok || !Array.isArray(body?.data)) {
    throw new Error("Could not load mobile money operators");
  }

  const pattern = operator === "airtel" ? /airtel/i : /(tnm|mpamba)/i;
  const match = body.data.find((op: { name?: string; ref_id?: string }) =>
    pattern.test(op?.name ?? "")
  );
  if (!match?.ref_id) throw new Error(`Operator ${operator} is not available`);

  operatorCache.set(operator, match.ref_id);
  return match.ref_id;
}

export async function initiateCharge(params: {
  chargeId: string;
  amount: number;
  mobile: string;
  operator: Operator;
  email?: string;
}) {
  const res = await fetch(`${BASE_URL}/mobile-money/payments/initialize`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({
      mobile_money_operator_ref_id: await getOperatorRefId(params.operator),
      mobile: params.mobile,
      amount: String(params.amount),
      charge_id: params.chargeId,
      ...(params.email ? { email: params.email } : {}),
    }),
  });

  const body = await res.json().catch(() => null);
  if (!res.ok || body?.status === "failed" || body?.status === "error") {
    console.error("PayChangu initialize failed:", res.status, body);
    throw new Error(body?.message || "Could not start the mobile money charge");
  }
  return body;
}

export type ChargeState = {
  state: "success" | "failed" | "pending";
  amount: number | null;
  raw: unknown;
};

/** Asks PayChangu for the real status of a charge. */
export async function verifyCharge(chargeId: string): Promise<ChargeState> {
  const res = await fetch(
    `${BASE_URL}/mobile-money/payments/${encodeURIComponent(chargeId)}/verify`,
    { headers: headers() },
  );
  const body = await res.json().catch(() => null);

  // A charge that PayChangu does not know yet is treated as still pending.
  if (!res.ok || !body?.data) {
    return { state: "pending", amount: null, raw: body };
  }

  const status = String(body.data.status ?? "").toLowerCase();
  const amount = Number(body.data.amount);

  if (status === "success" || status === "successful") {
    return { state: "success", amount: Number.isFinite(amount) ? amount : null, raw: body };
  }
  if (status === "failed" || status === "cancelled" || status === "canceled") {
    return { state: "failed", amount: null, raw: body };
  }
  return { state: "pending", amount: null, raw: body };
}

/** Constant time comparison of the webhook Signature header (hex HMAC SHA-256). */
export async function isValidWebhookSignature(
  rawBody: string,
  signature: string | null,
): Promise<boolean> {
  const secret = Deno.env.get("PAYCHANGU_WEBHOOK_SECRET");
  if (!secret || !signature) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(rawBody));
  const expected = Array.from(new Uint8Array(mac))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  const given = signature.trim().toLowerCase();
  if (given.length !== expected.length) return false;

  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ given.charCodeAt(i);
  }
  return diff === 0;
}
