// Browser side of the payment flow. All decisions (price, status, creating
// the membership or booking) happen in the Supabase edge functions.

const POLL_INTERVAL_MS = 3000;
const MAX_POLLS = 40; // about two minutes

const readError = async (error, fallback) => {
  try {
    const body = await error?.context?.json?.();
    if (body?.error) return body.error;
  } catch {
    // fall through to the generic message
  }
  return fallback;
};

export async function startPayment(supabase, { type, itemId, operator, phone }) {
  const { data, error } = await supabase.functions.invoke("start-payment", {
    body: { type, itemId, operator, phone },
  });

  if (error) {
    throw new Error(await readError(error, "Could not start the payment"));
  }
  if (!data?.success) {
    throw new Error(data?.error || "Could not start the payment");
  }
  return data.paymentId;
}

export async function checkPayment(supabase, paymentId) {
  const { data, error } = await supabase.functions.invoke("check-payment", {
    body: { paymentId },
  });

  if (error) {
    throw new Error(await readError(error, "Could not check the payment"));
  }
  return data?.status ?? "pending";
}

/**
 * Polls until the payment is completed or failed.
 * Resolves with "completed", "failed" or "timeout".
 * `isCancelled` lets the caller stop polling (for example on unmount).
 */
export async function waitForPayment(
  supabase,
  paymentId,
  { onTick, isCancelled = () => false } = {}
) {
  for (let attempt = 0; attempt < MAX_POLLS; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
    if (isCancelled()) return "cancelled";

    let status;
    try {
      status = await checkPayment(supabase, paymentId);
    } catch {
      // A failed check is not a failed payment. Keep trying.
      continue;
    }

    if (status === "completed" || status === "failed") return status;
    if (onTick) onTick(attempt + 1, MAX_POLLS);
  }
  return "timeout";
}
