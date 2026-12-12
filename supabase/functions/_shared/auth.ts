import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

export function serviceClient(): SupabaseClient {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );
}

/** Resolves the logged in user from the request's bearer token, or null. */
export async function getUser(req: Request) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return null;

  const client = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false },
    },
  );

  const { data, error } = await client.auth.getUser();
  if (error || !data?.user) return null;
  return data.user;
}

/**
 * Resolves the logged in user only if they are an admin
 * (a row with their id exists in public.admin_users).
 */
export async function getAdminUser(req: Request) {
  const user = await getUser(req);
  if (!user) return null;

  const { data, error } = await serviceClient()
    .from("admin_users")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  return !error && data ? user : null;
}
