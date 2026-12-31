// The first-visit tour: decides who gets it and when. The tour itself (tour.js) is only downloaded when it is shown.
import { store } from '../store.js';
import { sleep } from '../util.js';
import { configured, currentUser } from '../auth.js';
import { syncNow } from '../sync.js';

const NEW_FOR = 3 * 24 * 3600 * 1000;   // an older account that never saw the tour is not a new one
const isNew = u => !!u && Date.now() - Math.max(...[u.created_at, u.email_confirmed_at].map(d => Date.parse(d) || 0)) < NEW_FOR;
const page = () => location.hash.replace(/^#\/?/, '');
const canStart = () => !['login', 'signup'].includes(page().split('/')[0]);   // a log-in is still under way there
let busy = false;

/** Resolves once the log-in pages are left, on whatever page that is. */
const arrived = () => new Promise(done => {
  const look = () => { if (canStart()) { window.removeEventListener('hashchange', look); done(); } };
  window.addEventListener('hashchange', look);
  look();
});

/** Show the tour now (also from Settings). It opens Home by itself. back: the page to return to if he is sent away early. */
export async function playTour(user, back = '') {
  if (document.querySelector('.tour')) return;
  const { tour } = await import('./tour.js');
  await tour({ name: user?.user_metadata?.display_name || '', onEnd: () => {
    store.set('tour.done', Date.now());
    // his last buttons and the menu lead somewhere themselves: only then is the page no longer Home
    if (back) setTimeout(() => { if (!page()) location.hash = back; });
  } });
}

async function check() {
  if (busy || !store.get('acct.user', null) || store.get('tour.done', null)) return;
  busy = true;
  try {
    const user = await currentUser();
    if (!isNew(user)) return;
    await arrived();
    const asked = page() === 'profile' ? '' : location.hash;   // a log-in lands on Profile unless another page was asked for
    if (page() === 'profile') location.hash = '#/';
    await Promise.race([syncNow(), sleep(5000)]);   // the tour may have been seen on another device
    if (store.get('acct.user', null)?.id === user.id && !store.get('tour.done', null)) await playTour(user, asked.replace(/^#\/?$/, ''));
  } finally { busy = false; }
}

/** Called once by app.js: from then on every new account gets the tour after its first log-in. */
export function watchNewAccounts() {
  if (!configured()) return;
  const go = () => check().catch(e => console.warn('tour not shown', e));
  window.addEventListener('chessora-account', go);
  go();
}
