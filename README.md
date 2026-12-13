# BodyForge Pro

Gym website and admin dashboard. React, Vite and Tailwind on the front end,
Supabase for the database, auth and server functions, PayChangu for mobile
money payments.

## Run locally

```bash
npm install
cp .env.example .env   # then fill in the values
npm run dev
```

Other scripts: `npm run build`, `npm run lint`, `npm test`.

## Project layout

```
src/
  App.jsx            picks the public site or the admin dashboard
  PublicSite.jsx     the public site
  AdminApp.jsx       the admin dashboard (loaded only on /admin)
  sections/          landing page sections (classes, trainers, memberships...)
  modals/            login, forgot password, payment
  components/        shared pieces (toasts, navigation, confirm dialog...)
  admin/             admin pages, components and email helpers
  hooks/ lib/        shared hooks and plain helpers
supabase/
  functions/         server functions
  migrations/        database changes
tests/               server helper tests (node)
```

## Tests

`npm test` runs the server helper tests (phone validation, webhook
signatures) and the interface tests (vitest, with a fake Supabase client).
CI runs lint, tests and the build on every push.

## Server functions

All functions live in `supabase/functions`.

| Function | Who can call it | What it does |
| --- | --- | --- |
| `start-payment` | Logged in member | Looks up the real price and starts a mobile money charge |
| `check-payment` | Logged in member | Asks PayChangu for the status, then creates the membership or booking once paid |
| `paychangu-webhook` | PayChangu | Same as above, triggered by PayChangu. Verifies the signature |
| `send-email` | Admin | Sends branded emails through Brevo |
| `delete-user` | Admin | Archives a member's payments, then deletes their data and login |

The browser never sets a price or a payment status.

### Secrets

```bash
supabase secrets set \
  PAYCHANGU_SECRET_KEY=... \
  PAYCHANGU_WEBHOOK_SECRET=... \
  BREVO_API_KEY=... \
  SENDER_EMAIL=you@yourdomain.com \
  SENDER_NAME=BodyForge
```

Optional: `SUPPORT_EMAIL`, `ALLOWED_ORIGIN` (your site URL),
`CLASS_BOOKING_PRICE` and `TRAINER_SESSION_PRICE` (MWK, defaults 15000 and
25000), `PAYCHANGU_AIRTEL_REF_ID` and `PAYCHANGU_TNM_REF_ID` (only if the
operator lookup fails).

## Deploying

Do these in order.

1. Deploy the functions:
   `supabase functions deploy start-payment check-payment paychangu-webhook send-email delete-user`
2. In the PayChangu dashboard, set the webhook URL to
   `https://<project-ref>.supabase.co/functions/v1/paychangu-webhook` and
   copy its secret into `PAYCHANGU_WEBHOOK_SECRET`.
3. Deploy the front end.
4. Apply the migrations in `supabase/migrations` (`supabase db push`). They
   are named in order. The first one stops browsers from writing payments and
   memberships, so it must come after steps 1 to 3. The admin dashboard
   needs the third one for its numbers.
5. In the Supabase dashboard, Auth settings:
   - set the minimum password length to 8
   - turn on captcha protection with Cloudflare Turnstile and add the secret,
     then set `VITE_TURNSTILE_SITE_KEY` and redeploy the front end.

## Notes

- Card payments are removed for now. When they come back they must be
  charged and confirmed on the server, the same way mobile money is.
- Review the migrations before applying them. They assume the tables
  `payments`, `user_memberships`, `class_bookings`, `trainer_sessions`,
  `notifications`, `profiles` and `admin_users` (keyed by `id`).
