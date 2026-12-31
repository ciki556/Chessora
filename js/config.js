// Supabase project settings. Both values are public by design (the anon key only allows what the
// row-level-security policies in supabase/schema.sql allow). Find them in Supabase:
// Project Settings → API → Project URL and the "anon" / "publishable" key.
export const SUPABASE_URL = 'https://jdtgxrnoxfxvcgrmqyjf.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_fWVlmaUXVGJrGqnF4vrl3w_vbgiiy3H';

// Who runs the site. Shown on the About, Privacy and Terms pages (js/views/legal.js), so fill in everything before the site
// takes sign-ups. Everyone can read this. email: accounts, data and privacy; info: everything else.
export const OPERATOR = { name: '', country: '', email: 'support@chessora.net', info: 'info@chessora.net' };
