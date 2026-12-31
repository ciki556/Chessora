// Supabase Edge Function: proves that the signed-in user owns the chess.com account they linked.
// The user puts their code (e.g. "chessora-3fa9c1") in the Location field of their chess.com profile;
// this function reads the public profile and, if the code is there, marks the link as verified.
// Set-up steps: supabase/README.md
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

// Supabase provides these keys itself: a list of named keys, or one older key.
const key = (list: string, old: string) => {
  try { const k = JSON.parse(Deno.env.get(list) ?? '{}'); if (k.default) return k.default as string; } catch { /* use the older one */ }
  return Deno.env.get(old) ?? '';
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const url = Deno.env.get('SUPABASE_URL')!;
  const options = { auth: { persistSession: false, autoRefreshToken: false } };

  // who is asking: Supabase checks the log-in token
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: { user } } = await createClient(url, key('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY'), options).auth.getUser(token || 'none');
  if (!user) return json({ error: 'Log in first.' }, 401);

  const admin = createClient(url, key('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY'), options);
  const { data: p, error } = await admin.from('profiles').select('chesscom_username, verify_code').eq('id', user.id).maybeSingle();
  if (error) { console.error(error); return json({ error: 'The server could not read your profile.' }, 500); }
  if (!p?.chesscom_username || !p.verify_code) return json({ error: 'Link a chess.com username first.' }, 400);

  const r = await fetch(`https://api.chess.com/pub/player/${encodeURIComponent(p.chesscom_username.toLowerCase())}`, { headers: { 'User-Agent': 'chess-study-site/1.0' } });
  if (r.status === 404) return json({ error: `chess.com has no player called ${p.chesscom_username}.` }, 404);
  if (!r.ok) return json({ error: 'chess.com did not answer. Try again in a few minutes.' }, 502);
  const player = await r.json();
  if (![player.location, player.name].filter(Boolean).join(' ').includes(p.verify_code)) {
    return json({ verified: false, error: `The code ${p.verify_code} is not in the Location field of ${p.chesscom_username}'s chess.com profile yet. chess.com can take a few minutes to update it.` });
  }

  // only for the name that was just checked: it may have been changed in the meantime
  const { data: done, error: failed } = await admin.from('profiles').update({ chesscom_verified: true })
    .eq('id', user.id).eq('chesscom_username', p.chesscom_username).select('id');
  if (failed?.code === '23505') return json({ error: 'Another account has already verified this chess.com username.' }, 409);   // unique index in schema.sql
  if (failed) { console.error(failed); return json({ error: 'The server could not save this.' }, 500); }
  if (!done?.length) return json({ error: 'Your linked account changed. Try again.' }, 409);
  return json({ verified: true });
});
