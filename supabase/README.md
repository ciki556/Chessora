# Accounts: Supabase setup

1. **Tables.** Supabase dashboard → SQL Editor → New query → paste `schema.sql` → Run.
2. **Keys.** Project Settings → API: copy the Project URL and the `anon` / publishable key into `js/config.js`.
   Both are meant to be public. Never put the `service_role` / secret key in this repository.
3. **Allowed addresses.** Authentication → URL Configuration: set the Site URL to the address of the site and add
   every address it runs on to Redirect URLs, e.g. `https://ciki556.github.io/project1300/**` and
   `http://localhost:1300/**`. Confirmation and password-reset links only work for these.
4. **Verification (optional).** The "Verify now" button needs the edge function:
   `supabase functions deploy verify-chesscom --project-ref YOUR_REF`, or create a function with that name in the
   dashboard (Edge Functions) and paste `functions/verify-chesscom/index.ts`. Without it, linking still works.
