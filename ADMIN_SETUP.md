# Mahamagham Admin Dashboard Setup

The dashboard is served from `/admin/`. It does not change the public website, existing payment endpoints, or existing Supabase tables.

## 1. Configure Supabase Auth

1. Open the Mahamagham Supabase project.
2. Go to **Authentication → Users** and create each organiser account manually.
3. Keep public sign-ups disabled. The dashboard does not provide a sign-up form.
4. Copy the exact email addresses that should have admin access.

## 2. Configure Vercel environment variables

Keep the existing server-side variables already used by the payment APIs:

- `SUPABASE_URL`
- `SUPABASE_SECRET_KEY` (preferred) or the existing `SUPABASE_SERVICE_ROLE_KEY`

Add:

- `SUPABASE_ANON_KEY`: the Supabase anon/publishable key only. This is safe for the browser auth client; never use a secret/service-role key here.
- `ADMIN_EMAILS`: comma-separated allowlist, for example `organiser@example.com,finance@example.com`.

Set the variables for the correct Vercel environments (Production, and Preview only if preview admin access is wanted), then redeploy.

## 3. Sign in

Open `https://mahamagham.com/admin/` and sign in with a Supabase Auth user whose email is in `ADMIN_EMAILS`.

## Security model

- The browser receives only the Supabase URL and anon/publishable key.
- Every admin data API requires a Supabase access token and checks the authenticated email against `ADMIN_EMAILS`.
- The server-side Supabase secret key is used only in API functions and is never sent to the browser.
- Existing RLS settings remain unchanged. No public table policies or new database tables are added.
- Enquiry status changes are limited to `new`, `contacted`, and `closed`.
- Captured contribution totals include only `support_intents.status = 'paid'`; authorised-but-not-captured payments are not counted as captured revenue.

## Analytics note

The dashboard links to Vercel's analytics dashboard. The existing public site includes the Vercel Web Analytics script, but the presence of that script alone does not prove that analytics is enabled for the production Vercel project. Confirm it in Vercel. This first dashboard version does not invent visitor counts or store new visitor-tracking data.

## Current scope

- Overview metrics and recent enquiries
- Enquiry list, search, status filter, and status updates
- Payment records
- Link to Vercel visitor analytics

The dashboard reads the existing tables only. It does not edit payment records, issue refunds, change Razorpay settings, or modify the public site content.
