// Permanently deletes a member. Admin only.
// Payment and membership records are archived first (see the
// delete_user_data function in the migrations), and the login account is
// removed too so the email address can be reused.

import { json, preflight } from "../_shared/http.ts";
import { getAdminUser, serviceClient } from "../_shared/auth.ts";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return preflight();
  if (req.method !== "POST") {
    return json({ success: false, error: "Method not allowed" }, 405);
  }

  try {
    const adminUser = await getAdminUser(req);
    if (!adminUser) return json({ success: false, error: "Not authorized" }, 403);

    const { userId } = await req.json();
    if (typeof userId !== "string" || !UUID_PATTERN.test(userId)) {
      return json({ success: false, error: "Invalid user id" }, 400);
    }
    if (userId === adminUser.id) {
      return json({ success: false, error: "You cannot delete your own account" }, 400);
    }

    const admin = serviceClient();

    const { data: targetIsAdmin } = await admin
      .from("admin_users")
      .select("id")
      .eq("id", userId)
      .maybeSingle();
    if (targetIsAdmin) {
      return json(
        { success: false, error: "Remove admin access before deleting this user" },
        400,
      );
    }

    const { data: authData } = await admin.auth.admin.getUserById(userId);
    const email = authData?.user?.email ?? null;

    const { error: dataError } = await admin.rpc("delete_user_data", {
      target: userId,
      actor: adminUser.id,
      target_email: email,
    });
    if (dataError) {
      console.error("delete_user_data failed:", dataError);
      return json({ success: false, error: "Could not delete the user's data" }, 500);
    }

    const { error: authError } = await admin.auth.admin.deleteUser(userId);
    if (authError && !/not found/i.test(authError.message)) {
      console.error("deleteUser failed:", authError);
      return json(
        {
          success: false,
          error: "User data was removed but the login account could not be deleted. Try again.",
        },
        500,
      );
    }

    return json({ success: true });
  } catch (err) {
    console.error("delete-user error:", err);
    return json({ success: false, error: "Unexpected error" }, 500);
  }
});
