// The first-visit tour: decides who gets it and when. The tour itself (tour.js) is only downloaded when it is shown.
import { store } from '../store.js';
import { sleep } from '../util.js';
import { configured, currentUser } from '../auth.js';
import { syncNow } from '../sync.js';

const NEW_FOR = 3 * 24 * 3600 * 1000;   // an older account that never saw the tour is not a new one
const isNew = u => !!u && Date.now() - Math.max(...[u.created_at, u.email_confirmed_at].map(d => Date.parse(d) || 0)) < NEW_FOR;
const page = () => location.hash.replace(/^#\/?/, '');
const canStart = () => ['', 'profile'].includes(page());   // where a log-in lands; never in the middle of something else
let busy = false;

/** Resolves on Home or Profile, however long it takes to get there. */
const arrived = () => new Promise(done => {
  const look = () => { if (canStart()) { window.removeEventListener('hashchange', look); done(); } };
  window.addEventListener('hashchange', look);
  look();
});

/** Show the tour now (also from Settings). */
export async function playTour(user) {
  if (document.querySelector('.tour')) return;
  const { tour } = await import('./tour.js');
  await tour({ name: user?.user_metadata?.display_name || '', onEnd: () => store.set('tour.done', Date.now()) });
}

async function check() {
  if (busy || !store.get('acct.user', null) || store.get('tour.done', null)) return;
  busy = true;
  try {
    const user = await currentUser();
    if (!isNew(user)) return;
    await Promise.race([syncNow(), sleep(5000)]);   // the tour may have been seen on another device
    await arrived();
    if (store.get('acct.user', null)?.id === user.id && !store.get('tour.done', null)) await playTour(user);
  } finally { busy = false; }
}

/** Called once by app.js: from then on every new account gets the tour after its first log-in. */
export function watchNewAccounts() {
  if (!configured()) return;
  const go = () => check().catch(e => console.warn('tour not shown', e));
  window.addEventListener('chessora-account', go);
  go();
}
