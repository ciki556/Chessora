// Accounts: Supabase auth (email + password) and the profile row that links a chess.com username.
// The Supabase client is the vendored UMD build (vendor/supabase), loaded only when an account page needs it.
import { SUPABASE_URL, SUPABASE_ANON_KEY, OPERATOR } from './config.js';
import { store } from './store.js';

export const configured = () => !!(SUPABASE_URL && SUPABASE_ANON_KEY);
let clientP = null;

function loadScript(src) {
  return new Promise((res, rej) => {
    if (window.supabase?.createClient) return res();
    const s = document.createElement('script');
    s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load the Supabase client.'));
    document.head.append(s);
  });
}

export async function client() {
  if (!configured()) throw new Error('Accounts are not set up yet: add the Supabase URL and anon key to js/config.js.');
  if (!clientP) clientP = loadScript('vendor/supabase/supabase.js').then(() => {
    const c = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      // implicit: a link from an email also works in another browser than the one that asked for it (home-screen app, then Safari)
      auth: { flowType: 'implicit', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'p1300.auth' },
    });
    c.auth.onAuthStateChange((event, session) => {
      const was = store.get('acct.user', null);
      store.set('acct.user', session?.user ? { id: session.user.id, email: session.user.email } : null);
      if (event === 'PASSWORD_RECOVERY') location.hash = '#/login/reset';
      if ((was?.id || null) !== (session?.user?.id || null)) window.dispatchEvent(new Event('chessora-account'));
    });
    return c;
  });
  return clientP;
}

/** Set when the site was opened from an email link that no longer works; shown on the log-in page. */
export let linkError = '';

/** Opened from a link in an email: log in with what the link carries and go to the right page. */
export async function openEmailLink(q) {
  let to = q.get('type') === 'recovery' ? '#/login/reset' : '#/profile';
  if (q.get('access_token')) {
    const c = await client();
    const { error } = await c.auth.setSession({ access_token: q.get('access_token'), refresh_token: q.get('refresh_token') });
    if (error) linkError = msg(error);
  } else linkError = 'This link has expired or was already used. If your email is confirmed, just log in.';
  if (linkError) to = '#/login';
  history.replaceState(null, '', location.pathname + to);   // also takes the keys out of the address bar
}

/** The signed-in user, or null. */
export async function currentUser() {
  if (!configured()) return null;
  const c = await client();
  const { data } = await c.auth.getSession();
  return data.session?.user || null;
}

const msg = e => {
  const m = e?.message || String(e);
  if (/Invalid login credentials/i.test(m)) return 'Wrong email or password.';
  if (/Email not confirmed/i.test(m)) return 'Confirm your email first: open the link in the email we sent you.';
  if (/User already registered/i.test(m)) return 'There is already an account with this email. Log in instead.';
  if (/Password should be at least/i.test(m)) return 'The password is too short. Use at least 8 characters.';
  if (/rate limit/i.test(m)) return 'Too many tries. Wait a minute and try again.';
  if (/Failed to fetch|NetworkError/i.test(m)) return 'Could not reach the account server. Check your connection.';
  return m;
};
const redirect = () => location.origin + location.pathname + '#/profile';

export async function signUp(email, password, displayName) {
  const c = await client();
  const { data, error } = await c.auth.signUp({ email, password, options: { data: { display_name: displayName }, emailRedirectTo: redirect() } });
  if (error) throw new Error(msg(error));
  return { needsConfirm: !data.session };
}
export async function logIn(email, password) {
  const c = await client();
  const { error } = await c.auth.signInWithPassword({ email, password });
  if (error) throw new Error(msg(error));
}
export async function logOut() {
  const c = await client();
  // save the last changes first, but do not wait for a bad connection
  await Promise.race([import('./sync.js').then(s => s.syncNow()), new Promise(r => setTimeout(r, 4000))]).catch(() => {});
  await c.auth.signOut();
}
export async function sendReset(email) {
  const c = await client();
  const { error } = await c.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname + '#/login/reset' });
  if (error) throw new Error(msg(error));
}
export async function setPassword(password) {
  const c = await client();
  const { error } = await c.auth.updateUser({ password });
  if (error) throw new Error(msg(error));
}

/* ---------------------------------------------------------------- profile row */
export async function getProfile() {
  const c = await client();
  const u = await currentUser();
  if (!u) return null;
  const { data, error } = await c.from('profiles').select('*').eq('id', u.id).maybeSingle();
  if (error) throw new Error(msg(error));
  return data;
}
export async function updateProfile(fields) {
  const c = await client();
  const u = await currentUser();
  const { data, error } = await c.from('profiles').update(fields).eq('id', u.id).select('*').single();
  if (error) throw new Error(msg(error));
  return data;
}
/** Everything the account holds: login, profile row and progress. */
export async function accountData() {
  const c = await client(), u = await currentUser();
  const get = async t => { const { data, error } = await c.from(t).select('*').eq(t === 'profiles' ? 'id' : 'user_id', u.id).maybeSingle(); if (error) throw new Error(msg(error)); return data; };
  return { account: { id: u.id, email: u.email, created_at: u.created_at, last_sign_in_at: u.last_sign_in_at }, profile: await get('profiles'), progress: await get('progress') };
}
/** Delete the account for good (public.delete_my_account in supabase/schema.sql). The password is asked again first. */
export async function deleteAccount(password) {
  const c = await client(), u = await currentUser();
  if (!u) throw new Error('Log in first.');
  const { error: wrong } = await c.auth.signInWithPassword({ email: u.email, password });
  if (wrong) throw new Error(/Invalid login credentials/i.test(wrong.message) ? 'Wrong password.' : msg(wrong));
  const { error } = await c.rpc('delete_my_account');
  if (error) {
    console.error(error);
    throw new Error(`The account could not be deleted here. Nothing was removed.${OPERATOR.email ? ` Write to ${OPERATOR.email} and we will delete it for you.` : ''}`);
  }
  await c.auth.signOut({ scope: 'local' }).catch(() => {});
}
/** Remove everything the site keeps in this browser. Reload the page afterwards. */
export function clearBrowser() {
  for (const k of Object.keys(localStorage)) if (k === 'project1300.v1' || k.startsWith('p1300.')) localStorage.removeItem(k);
}
export async function verifyChesscom() {
  const c = await client();
  const { data, error } = await c.functions.invoke('verify-chesscom', { method: 'POST' });
  if (error) {
    let detail = null;
    try { detail = await error.context?.json(); } catch { /* ignore */ }
    if (detail?.error) throw new Error(detail.error);
    if (/Failed to send|not found|404/i.test(error.message)) throw new Error('The verify-chesscom function is not deployed on the server yet.');
    throw new Error(msg(error));
  }
  if (!data.verified) throw new Error(data.error || 'Not verified yet.');
  return true;
}
