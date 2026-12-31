# Chessora: notes for Claude

Every push to `main` goes live on chessora.net.

## Open before the legal pages go live (postponed by the owner on 31 Dec 2026)

Remind the owner of these before merging `claude/funny-mendel-li9por` or touching accounts. Delete each line when done.

- [ ] Operator name and country in `OPERATOR` (`js/config.js`). Ask the owner; do not guess. The pages show "name to be added" until then.
- [ ] support@chessora.net and info@chessora.net exist and receive mail (e.g. Cloudflare Email Routing).
- [ ] `supabase/schema.sql` run again in Supabase, or *Delete my account* does not work. Then try it with a test account.
- [ ] `#/privacy` matches the real setup: no Cloudflare Web Analytics, and the providers named there are right.
- [ ] Data-processing agreements accepted: Supabase, Cloudflare, email sender.
- [ ] A lawyer in Serbia has read the terms and privacy policy, including the minimum age of 15.

## Later

- [ ] Owner to decide whether to clean the git history.
- [ ] Page versions missing for some Wikipedia copies and all Wikibooks copies in `sources/`.
- [ ] Before earning any money: replace the Staunty pieces (non-commercial licence), make Game Review less like chess.com's,
      check the name Chessora in the trademark registers, get business and tax advice.
