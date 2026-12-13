const todayISO = () => new Date().toISOString().split("T")[0];

/**
 * The member's current membership, or null.
 * A membership counts only while its end date has not passed, even if its
 * status was never switched off.
 */
export async function fetchActiveMembership(supabase, userId) {
  const { data } = await supabase
    .from("user_memberships")
    .select("*, membership_plans(*)")
    .eq("user_id", userId)
    .eq("status", "active")
    .gte("end_date", todayISO())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return data ?? null;
}
