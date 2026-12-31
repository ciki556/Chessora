// The app needs an account. Without one only the welcome, log-in and sign-up pages open, and a plain visit to the
// app's address gets the welcome page (js/views/welcome.js). This decides what is shown; what an account may read is decided by the server (supabase/).
import { configured } from './auth.js';
import { store } from './store.js';

const NEXT = 'p1300.next';   // the page that was asked for before logging in
const name = hash => hash.replace(/^#\/?/, '').split('/')[0];

/** Pages that open without an account. */
export const pass = hash => ['welcome', 'login', 'signup'].includes(name(hash));
/** Nobody is logged in. Never while accounts are not set up (js/config.js). */
export const locked = () => configured() && !store.get('acct.user', null);

const known = () => !!localStorage.getItem('p1300.sync');   // an account was used in this browser before
/** Trained here before accounts were needed: signing up keeps that progress. */
export const hasProgress = () => ['days', 'book.read', 'my.cards'].some(k => Object.keys(store.get(k, null) || {}).length);

/** Where to send someone who may not see this page, or null. */
export function front(hash) {
  if (!locked() || pass(hash)) return null;
  if (!name(hash)) return '#/welcome';
  sessionStorage.setItem(NEXT, hash);
  return known() ? '#/login' : '#/welcome';
}
/** After logging in: the page that was asked for, else Home. */
export function next() {
  const to = sessionStorage.getItem(NEXT) || '#/';
  sessionStorage.removeItem(NEXT);
  return to;
}
