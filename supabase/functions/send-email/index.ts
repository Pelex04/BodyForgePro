// Sends transactional emails through Brevo.
// Only logged in admins (rows in public.admin_users) may call this function.
//
// Required secrets:   BREVO_API_KEY, SENDER_EMAIL
// Optional secrets:   SENDER_NAME (default "BodyForge"), SUPPORT_EMAIL, ALLOWED_ORIGIN
// Provided by Supabase automatically: SUPABASE_URL, SUPABASE_ANON_KEY

import { createClient } from "npm:@supabase/supabase-js@2";

const MAX_SUBJECT_LENGTH = 200;
const MAX_BODY_LENGTH = 10000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const allowedOrigin = Deno.env.get("ALLOWED_ORIGIN") ?? "*";

const corsHeaders = {
  "Access-Control-Allow-Origin": allowedOrigin,
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  Vary: "Origin",
};

const json = (payload: unknown, status = 200) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

async function requireAdmin(req: Request): Promise<boolean> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return false;

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!supabaseUrl || !anonKey) return false;

  // Act as the caller so row level security applies to the lookup.
  const client = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: userData, error: userError } = await client.auth.getUser();
  if (userError || !userData?.user) return false;

  const { data: adminRow, error: adminError } = await client
    .from("admin_users")
    .select("id")
    .eq("id", userData.user.id)
    .maybeSingle();

  return !adminError && !!adminRow;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return json({ success: false, error: "Method not allowed" }, 405);
  }

  try {
    if (!(await requireAdmin(req))) {
      return json({ success: false, error: "Not authorized" }, 403);
    }

    const brevoApiKey = Deno.env.get("BREVO_API_KEY");
    const senderEmail = Deno.env.get("SENDER_EMAIL");
    if (!brevoApiKey || !senderEmail) {
      console.error("BREVO_API_KEY or SENDER_EMAIL is not configured");
      return json({ success: false, error: "Email service not configured" }, 500);
    }

    const { to, subject, body, type } = await req.json();

    if (!to || !subject || !body) {
      return json(
        { success: false, error: "Missing fields: to, subject, body" },
        400,
      );
    }
    if (
      typeof to !== "string" ||
      typeof subject !== "string" ||
      typeof body !== "string"
    ) {
      return json({ success: false, error: "Invalid field types" }, 400);
    }
    if (!EMAIL_PATTERN.test(to)) {
      return json({ success: false, error: "Invalid recipient address" }, 400);
    }
    if (subject.length > MAX_SUBJECT_LENGTH || body.length > MAX_BODY_LENGTH) {
      return json({ success: false, error: "Subject or body too long" }, 400);
    }

    const htmlContent = generateEmailHTML(body, type || "booking", subject);

    const brevoResponse = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-key": brevoApiKey,
      },
      body: JSON.stringify({
        sender: {
          name: Deno.env.get("SENDER_NAME") ?? "BodyForge",
          email: senderEmail,
        },
        to: [{ email: to }],
        subject,
        htmlContent,
      }),
    });

    if (!brevoResponse.ok) {
      // Keep provider details in the logs, not in the response.
      console.error("Brevo API error:", await brevoResponse.text());
      return json({ success: false, error: "Failed to send email" }, 502);
    }

    return json({ success: true, message: "Email sent successfully" });
  } catch (err) {
    console.error("Function error:", err);
    return json({ success: false, error: "Unexpected error" }, 500);
  }
});

function generateEmailHTML(body: string, type: string, subject: string): string {
  const safeSubject = escapeHtml(subject);
  const formattedBody = escapeHtml(body).replace(/\r?\n/g, "<br>");
  const supportEmail = escapeHtml(
    Deno.env.get("SUPPORT_EMAIL") ?? Deno.env.get("SENDER_EMAIL") ?? "",
  );
  const supportLink = supportEmail
    ? `<div style="margin-top:20px;">
         <a href="mailto:${supportEmail}" style="color:#ef4444;text-decoration:none;font-weight:bold;font-size:14px;">Contact Support</a>
       </div>`
    : "";

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${safeSubject}</title>
    </head>
    <body style="margin:0;padding:0;background-color:#000;font-family:Arial,sans-serif;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#000;">
        <tr>
          <td align="center" style="padding:40px 20px;">
            <table width="600" cellpadding="0" cellspacing="0" style="background-color:#1a1a1a;border:2px solid #ef4444;border-radius:12px;overflow:hidden;">
              <tr>
                <td style="background:linear-gradient(135deg,#ef4444 0%,#dc2626 100%);padding:30px;text-align:center;">
                  <h1 style="color:#fff;margin:0;font-size:32px;font-weight:bold;text-transform:uppercase;letter-spacing:2px;">
                    <span style="color:#fff;">BODY</span><span style="color:#fecaca;">FORGE</span>
                  </h1>
                  <p style="color:#fecaca;margin:10px 0 0 0;font-size:14px;text-transform:uppercase;letter-spacing:1px;">
                    ${getTypeLabel(type)}
                  </p>
                </td>
              </tr>
              <tr>
                <td style="padding:40px 30px;color:#fff;">
                  <div style="line-height:1.8;font-size:16px;color:#d1d5db;">
                    ${formattedBody}
                  </div>
                </td>
              </tr>
              <tr>
                <td style="background-color:#0a0a0a;padding:30px;text-align:center;border-top:1px solid #374151;">
                  <p style="color:#9ca3af;margin:0 0 10px 0;font-size:14px;">This is an automated message from BodyForge</p>
                  <p style="color:#6b7280;margin:0;font-size:12px;">&copy; ${new Date().getFullYear()} BodyForge. All rights reserved.</p>
                  ${supportLink}
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;
}

function getTypeLabel(type: string): string {
  switch (type) {
    case "booking":
      return "Booking Confirmation";
    case "inquiry":
      return "Inquiry Response";
    case "membership":
      return "Membership Update";
    default:
      return "Notification";
  }
}
