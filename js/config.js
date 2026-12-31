// Supabase project settings. Both values are public by design (the anon key only allows what the
// row-level-security policies in supabase/schema.sql allow). Find them in Supabase:
// Project Settings → API → Project URL and the "anon" / "publishable" key.
export const SUPABASE_URL = 'https://jdtgxrnoxfxvcgrmqyjf.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_fWVlmaUXVGJrGqnF4vrl3w_vbgiiy3H';

// Who runs the site. Shown on the About, Privacy and Terms pages (js/views/legal.js), so fill in all three before the site
// takes sign-ups. Everyone can read this: use an email address meant for the public.
export const OPERATOR = { name: '', country: '', email: '' };
