# Accounts: Supabase setup

1. **Tables.** Supabase dashboard → SQL Editor → New query → paste `schema.sql` → Run. Run it again after it changes; it
   is safe to repeat. *Delete my account* needs the `delete_my_account` function at the end of it.
2. **Keys.** Project Settings → API: copy the Project URL and the `anon` / publishable key into `js/config.js`.
   Both are meant to be public. Never put the `service_role` / secret key in this repository.
3. **Allowed addresses.** Authentication → URL Configuration: set the Site URL to `https://chessora.net` and add
   every address it runs on to Redirect URLs, e.g. `https://chessora.net/**` and
   `http://localhost:1300/**`. Confirmation and password-reset links only work for these.
4. **Email.** Authentication → Emails → SMTP Settings: add your own sender. The built-in one is for testing only.
5. **Verification (optional).** The "Verify now" button needs an edge function. Dashboard → Edge Functions → Deploy a new
   function → Via Editor: name it `verify-chesscom`, paste `functions/verify-chesscom/index.ts`, deploy. Then turn off
   "Verify JWT with legacy secret" in its settings (the function checks the log-in itself). Without it, linking still works.
6. **Before taking sign-ups.** Fill in `OPERATOR` in `js/config.js`. Accept or save the data-processing agreements of
   Supabase, Cloudflare and the email sender. Set the minimum password length to 8 (Authentication → Sign In / Providers →
   Email). Turn on two-factor log-in for Supabase, Cloudflare and GitHub. If you add analytics, change `#/privacy` first.
