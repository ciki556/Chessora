// App shell: sidebar navigation + hash router. Each page lives in js/views/*.js.
import { h, esc } from './util.js';
import { store, streak } from './store.js';
import { theme, setTheme } from './look.js';
import { flame, doneOn, celebrate } from './streak.js';
import * as auth from './auth.js';

const NAV = [
  { sec: 'Learn' },
  { path: '', label: 'Home', icon: 'wP' },
  { path: 'book', label: 'Lessons', icon: 'wB' },
  { path: 'openings', label: 'Openings', icon: 'wQ' },
  { path: 'masters', label: 'Guess the Move', icon: 'wK' },
  { sec: 'Practise' },
  { path: 'endgames', label: 'Endgame Trainer', icon: 'wK' },
  { path: 'puzzles', label: 'Puzzles', icon: 'wN' },
  { path: 'safety', label: 'Blunder Check', icon: 'bP' },
  { path: 'calc', label: 'Calculation Gym', icon: 'bK' },
  { path: 'vision', label: 'Board Vision', icon: 'bB' },
  { path: 'spar', label: 'Sparring', icon: 'bN' },
  { sec: 'Review' },
  { path: 'profile', label: 'Profile', icon: 'wK' },
  { path: 'progress', label: 'Progress', icon: 'wP' },
  { path: 'streak', label: 'Streak', flame: true },
  { path: 'mistakes', label: 'My Mistakes', icon: 'bQ' },
  { path: 'review', label: 'Game Review', logo: true },
  { path: 'games', label: 'My Games', icon: 'wR' },
  { path: 'sources', label: 'Sources', icon: 'bR' },
  { path: 'settings', label: 'Settings', icon: 'bK' },
];

const routes = {
  '': () => import('./views/home.js'),
  book: () => import('./views/book.js'),
  learn: () => import('./views/lesson.js'),
  openings: () => import('./views/openings.js'),
  train: () => import('./views/train.js'),
  endgames: () => import('./views/endgames.js'),
  puzzles: () => import('./views/puzzles.js'),
  safety: () => import('./views/safety.js'),
  calc: () => import('./views/calc.js'),
  vision: () => import('./views/vision.js'),
  spar: () => import('./views/spar.js'),
  mistakes: () => import('./views/mistakes.js'),
  profile: () => import('./views/profile.js'),
  streak: () => import('./views/streak.js'),
  progress: () => import('./views/progress.js'),
  masters: () => import('./views/masters.js'),
  welcome: () => import('./views/welcome.js'),
  login: () => import('./views/login.js'),
  signup: () => import('./views/signup.js'),
  review: () => import('./views/review.js'),
  games: () => import('./views/games.js'),
  sources: () => import('./views/sources.js'),
  settings: () => import('./views/settings.js'),
};

const main = document.getElementById('main');
const nav = document.getElementById('nav');
let cleanup = null;
let token = 0;

function drawNav(active) {
  nav.textContent = '';
  for (const it of NAV) {
    if (it.sec) { nav.append(h('div', { class: 'sec' }, it.sec)); continue; }
    nav.append(h('a', { href: '#/' + it.path, class: it.path === active ? 'on' : '' },
      it.flame ? flame(doneOn(new Date())) : h('img', { src: it.logo ? 'img/favicon.png?v=3' : `img/pieces/${it.icon}.svg`, alt: '' }), it.label));
  }
  const s = streak();
  const chip = document.getElementById('topStreak');
  chip.replaceChildren(flame(doneOn(new Date())), String(s));
  chip.setAttribute('aria-label', `${s} day streak`);
  const acct = store.get('acct.user', null);
  document.getElementById('sideFoot').innerHTML =
    `<b>${s}</b> day streak · <b>${Object.keys(store.get('book.read', {})).length}</b> lessons done<br>` +
    (acct ? `Saved to your account · <a href="#/profile">${esc(acct.email)}</a>` : `Progress is saved in this browser. <a href="#/login">Log in</a> · <a href="#/signup">Sign up</a>`);
}

function currentNav() { const n = location.hash.replace(/^#\/?/, '').split('/')[0]; return n === 'train' ? 'openings' : n === 'learn' ? 'book' : n === 'signup' || n === 'login' ? 'profile' : n; }

// ---- the site is for people with an account: everyone else gets the welcome page, log-in and sign-up.
// Without a Supabase project in js/config.js there are no accounts, and the site is open.
const OPEN = ['welcome', 'login', 'signup'];
/** Where someone without a session goes: a link into the site from a browser that has been logged in before means "log in again". */
const door = () => { let known = false; try { known = !!localStorage.getItem('p1300.sync'); } catch { /* storage blocked */ } return known && location.hash.replace(/^#\/?/, '') ? '#/login' : '#/welcome'; };
const lockedOut = () => auth.configured() && !auth.loggedIn();

async function route() {
  const my = ++token;
  const locked = lockedOut();
  if (locked && !OPEN.includes(location.hash.replace(/^#\/?/, '').split('/')[0])) {
    const to = door();
    auth.askFor(location.hash);
    history.replaceState(null, '', location.pathname + location.search + to);
  }
  document.documentElement.classList.toggle('locked', locked);   // no menus around the log-in pages
  const parts = decodeURIComponent(location.hash.replace(/^#\/?/, '')).split('/');
  const name = routes[parts[0]] ? parts[0] : '';
  drawNav(currentNav());
  toggleMenu(false);
  try { cleanup?.(); } catch { /* ignore */ }
  cleanup = null;
  document.getElementById('topTitle').textContent = '';
  main.innerHTML = '<div class="loading">Loading…</div>';
  window.scrollTo(0, 0);
  try {
    const mod = await routes[name]();
    if (my !== token) return;
    main.textContent = '';
    const tabs = sectionTabs(name, parts.slice(1));
    if (tabs) main.append(tabs);
    const c = await mod.render(main, parts.slice(1));
    if (my !== token) { try { c?.(); } catch { /* ignore */ } return; }
    cleanup = c || null;
  } catch (err) {
    console.error(err);
    main.innerHTML = '';
    main.append(h('div', { class: 'wrap' }, h('div', { class: 'card' },
      h('h2', { style: { marginTop: 0 } }, 'Something went wrong'),
      h('p', { class: 'muted' }, String(err.message || err)),
      h('p', { class: 'small muted' }, 'If you opened index.html directly from the file system, start the local server instead (start.bat or start.sh) and open http://localhost:1300 — browsers block modules and the chess engine on file:// pages.'))));
  }
}

window.addEventListener('hashchange', route);
store.onChange(() => drawNav(currentNav()));

// ---- phone menu: a button in the bottom left corner opens a full-screen list, Home nearest the thumb.
// Related pages share one entry; tabs at the top of those pages switch between them.
const ICONS = {
  home: 'M4 11L12 4.5L20 11M6.3 9.5V19.5H17.7V9.5M10 19.5V14.5H14V19.5',
  book: 'M12 6.8C10 5.1 7 4.7 3.6 5V18.2C7 17.9 10 18.3 12 20C14 18.3 17 17.9 20.4 18.2V5C17 4.7 14 5.1 12 6.8ZM12 6.8V20',
  rook: 'M6.2 4.5V9.2L8.6 11.2V16.2H15.4V11.2L17.8 9.2V4.5H14.8V6.6H13.4V4.5H10.6V6.6H9.2V4.5ZM5.8 19.8H18.2',
  puzzle: 'M4.5 8H9.1A2.35 2.35 0 1 1 13.3 8H17V12.1A2.35 2.35 0 1 1 17 16.3V20H4.5V15.9A2.1 2.1 0 1 0 4.5 12.1Z',
  target: 'M12 3.8A8.2 8.2 0 1 0 12 20.2A8.2 8.2 0 1 0 12 3.8ZM12 8.2A3.8 3.8 0 1 0 12 15.8A3.8 3.8 0 1 0 12 8.2ZM12 11.95V12.05',
  person: 'M12 4A3.9 3.9 0 1 0 12 11.8A3.9 3.9 0 1 0 12 4ZM4.6 20C5.2 16.6 8.2 14.8 12 14.8C15.8 14.8 18.8 16.6 19.4 20',
  history: 'M4.2 9.2A8.3 8.3 0 1 1 3.8 13M3.6 4.6V9.4H8.4M12 7.6V12.3L15.2 14.4',
  sliders: 'M4 7.5H12.6M17.4 7.5H20M4 16.5H6.6M11.4 16.5H20M15 5.1A2.4 2.4 0 1 0 15 9.9A2.4 2.4 0 1 0 15 5.1ZM9 14.1A2.4 2.4 0 1 0 9 18.9A2.4 2.4 0 1 0 9 14.1Z',
  login: 'M13.5 4.5H19V19.5H13.5M4 12H14M10.3 8.2L14 12L10.3 15.8',
};
const icon = name => h('span', { class: 'mi', 'aria-hidden': 'true', html: `<svg viewBox="0 0 24 24"><path d="${ICONS[name]}"/></svg>` });
const MENU = [
  { label: 'Settings', icon: 'sliders', pages: [['settings', 'Settings']] },
  { label: 'Profile', icon: 'person', pages: [['profile', 'Profile'], ['progress', 'Progress'], ['streak', 'Streak']] },
  { label: 'My games', icon: 'history', pages: [['games', 'My games'], ['review', 'Review'], ['mistakes', 'Mistakes']] },
  { label: 'Training', icon: 'target', pages: [['calc', 'Gym'], ['safety', 'Blunders'], ['vision', 'Vision'], ['endgames', 'Endgames'], ['spar', 'Sparring']] },
  { label: 'Puzzles', icon: 'puzzle', pages: [['puzzles', 'Puzzles']] },
  { label: 'Openings', icon: 'rook', pages: [['openings', 'Openings']] },
  { label: 'Lessons', icon: 'book', pages: [['book', 'Lessons'], ['masters', 'Guess the move'], ['sources', 'Sources']] },
  { label: 'Home', icon: 'home', pages: [['', 'Home']] },
];
const groupOf = p => MENU.find(g => g.pages.some(x => x[0] === p));
/** Tabs between the pages of one menu entry; none while solving, playing or reading a chapter. */
function sectionTabs(name, args) {
  const g = groupOf(name);
  if (!g || g.pages.length < 2 || (args.length && args[0] !== 'all' && ['calc', 'spar', 'book', 'review', 'masters'].includes(name)) || args[0] === 'train') return null;
  return h('nav', { class: 'sec-tabs', 'aria-label': g.label }, g.pages.map(([p, label]) =>
    h('a', { href: '#/' + p, class: p === name ? 'on' : '', ...(p === name ? { 'aria-current': 'page' } : {}) }, label)));
}
const menu = document.getElementById('menu'), fab = document.getElementById('fab');
function drawMenu() {
  const active = currentNav(), list = document.getElementById('menuList');
  list.textContent = '';
  MENU.forEach((g, i) => {
    const on = g === groupOf(active);
    list.append(h('a', { href: '#/' + g.pages[0][0], class: on ? 'on' : '', style: { '--i': MENU.length - 1 - i }, ...(on ? { 'aria-current': 'page' } : {}) }, icon(g.icon), g.label));
  });
  const acct = document.getElementById('menuAcct'), inn = store.get('acct.user', null);
  acct.replaceChildren(icon(inn ? 'person' : 'login'), inn ? 'Account' : 'Log in');
  acct.href = inn ? '#/profile' : '#/login';
}
function toggleMenu(open = !document.body.classList.contains('menu-open')) {
  if (open) drawMenu();
  document.body.classList.toggle('menu-open', open);
  drawTheme();
  menu.setAttribute('aria-hidden', String(!open));
  fab.setAttribute('aria-expanded', String(open));
  fab.setAttribute('aria-label', open ? 'Close the menu' : 'Open the menu');
}
fab.addEventListener('click', () => toggleMenu());
menu.addEventListener('click', e => { if (!e.target.closest('button')) toggleMenu(false); });   // a page, or the empty space
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { toggleMenu(false); fab.focus(); } });
matchMedia('(min-width: 901px)').addEventListener('change', e => { if (e.matches) toggleMenu(false); });
window.addEventListener('hashchange', drawMenu);
drawMenu();

// ---- no zooming: pinch (Safari gestures), ctrl + wheel, ctrl +/-/0
for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
document.addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey) e.preventDefault(); }, { passive: false });
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && ['+', '=', '-', '_', '0'].includes(e.key)) e.preventDefault(); });
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });

document.body.classList.toggle('board-green', store.get('boardTheme', 'brown') === 'green');
store.onChange(() => document.body.classList.toggle('board-green', store.get('boardTheme', 'brown') === 'green'));
// light / dark mode buttons (sidebar and phone menu); accent colour and the rest are on the Settings page
const themeBtns = ['themeBtn', 'menuTheme'].map(id => document.getElementById(id));
function drawTheme() {
  const light = theme() === 'light';
  for (const b of themeBtns) { b.textContent = light ? '☾  Dark mode' : '☀  Light mode'; b.title = `Switch to ${light ? 'dark' : 'light'} mode`; }
  // the strip behind the phone's clock matches the page
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
}
for (const b of themeBtns) b.addEventListener('click', () => setTheme(theme() === 'light' ? 'dark' : 'light'));
window.addEventListener('chessora-look', drawTheme);
window.addEventListener('chessora-streak', celebrate);
drawTheme();
const fromEmail = /[#&](access_token|error)=/.test(location.hash) ? new URLSearchParams(location.hash.slice(1)) : null;
if (fromEmail) Promise.resolve(auth.configured() && auth.openEmailLink(fromEmail)).catch(() => {}).then(route); else route();

// ---- accounts: restore the session on load, follow log-in / log-out, keep progress saved (js/sync.js)
/** Logged out (here, in another tab, or by the server): leave the page that is open. */
function checkAccount() {
  if (lockedOut() && !OPEN.includes(location.hash.replace(/^#\/?/, '').split('/')[0])) route();
  else drawNav(currentNav());
}
(async () => {
  if (!auth.configured()) return;
  window.addEventListener('chessora-account', checkAccount);
  window.addEventListener('storage', e => {
    if (e.key !== null && e.key !== 'p1300.auth') return;
    // logged in in another tab: this one can go on too
    if (auth.loggedIn() && document.documentElement.classList.contains('locked')) location.replace(auth.afterLogIn());
    else checkAccount();
  });
  if (auth.loggedIn()) await auth.currentUser().catch(() => null);   // waits until the kept session is checked
  checkAccount();
  (await import('./sync.js')).startSync();
})();
// progress arrived from another device: show it on the overview pages (never in the middle of an exercise)
window.addEventListener('chessora-news', () => {
  const [page, ...rest] = location.hash.replace(/^#\/?/, '').split('/');
  if (['', 'mistakes', 'games', 'streak', 'progress', 'book', 'puzzles', 'openings', 'endgames'].includes(page) && !rest.length && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) route();
});
// a new account gets a tour of the site from the knight after its first log-in
import('./tour/index.js').then(t => t.watchNewAccounts());
