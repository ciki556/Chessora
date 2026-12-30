// Supabase Edge Function: proves that the signed-in user owns the chess.com account they linked.
// The user puts their verify code (e.g. "p1300-3fa9c1") in the Location field of their chess.com profile;
// this function reads the public chess.com profile and, if the code is there, marks the link verified.
// Runs with the service role, so users cannot set chesscom_verified themselves.
//
// Deploy:  supabase functions deploy verify-chesscom
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.121.0';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const url = Deno.env.get('SUPABASE_URL')!;
  const auth = req.headers.get('Authorization') ?? '';
  // who is asking (their own JWT)
  const asUser = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
  const { data: { user } } = await asUser.auth.getUser();
  if (!user) return json({ error: 'Not signed in.' }, 401);

  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: p, error } = await admin.from('profiles').select('chesscom_username, verify_code').eq('id', user.id).single();
  if (error || !p?.chesscom_username) return json({ error: 'Link a chess.com username first.' }, 400);

  const r = await fetch(`https://api.chess.com/pub/player/${encodeURIComponent(p.chesscom_username.toLowerCase())}`, {
    headers: { 'User-Agent': 'project1300-study-site/1.0' },
  });
  if (!r.ok) return json({ error: `chess.com has no player called ${p.chesscom_username}.` }, 404);
  const player = await r.json();
  const fields = [player.location, player.name].filter(Boolean).join(' ');
  if (!p.verify_code || !fields.includes(p.verify_code)) {
    return json({ verified: false, error: `The code ${p.verify_code} is not in the Location field of ${p.chesscom_username}'s chess.com profile yet. chess.com can take a few minutes to update it.` });
  }
  // a chess.com account can be verified by one site account only
  const { data: taken } = await admin.from('profiles').select('id').ilike('chesscom_username', p.chesscom_username)
    .eq('chesscom_verified', true).neq('id', user.id).limit(1);
  if (taken?.length) return json({ verified: false, error: 'Another account has already verified this chess.com username.' }, 409);

  const { error: upErr } = await admin.from('profiles').update({ chesscom_verified: true }).eq('id', user.id);
  if (upErr) return json({ error: upErr.message }, 500);
  return json({ verified: true });
});
