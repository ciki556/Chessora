// The app needs an account. Without one only the log-in and sign-up pages open, and a plain visit to the site's address
// goes to the website (website/). This decides what is shown; what an account may read is decided by the server (supabase/).
import { configured } from './auth.js';
import { store } from './store.js';

const NEXT = 'p1300.next';   // the page that was asked for before logging in
const name = hash => hash.replace(/^#\/?/, '').split('/')[0];

/** Pages that open without an account. */
export const pass = hash => ['login', 'signup'].includes(name(hash));
/** Nobody is logged in. Never while accounts are not set up (js/config.js). */
export const locked = () => configured() && !store.get('acct.user', null);

const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
  || document.referrer.startsWith('android-app://net.chessora.app');   // opened by the Android app (android/)
const known = () => !!localStorage.getItem('p1300.sync');   // an account was used in this browser before
/** Trained here before accounts were needed: signing up keeps that progress. */
export const hasProgress = () => ['days', 'book.read', 'my.cards'].some(k => Object.keys(store.get(k, null) || {}).length);

/** Where to send someone who may not see this page, or null. */
export function front(hash) {
  if (!locked() || pass(hash)) return null;
  if (name(hash)) sessionStorage.setItem(NEXT, hash);
  else if (!installed() && !known() && !hasProgress()) return 'website/';
  return known() ? '#/login' : '#/signup';
}
/** After logging in: the page that was asked for, else the profile. */
export function next() {
  const to = sessionStorage.getItem(NEXT) || '#/profile';
  sessionStorage.removeItem(NEXT);
  return to;
}
