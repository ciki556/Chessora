// App shell: sidebar navigation + hash router. Each page lives in js/views/*.js.
import { h, esc } from './util.js';
import { store, streak } from './store.js';

const NAV = [
  { sec: 'Learn' },
  { path: '', label: 'Home', icon: 'wP' },
  { path: 'book', label: 'The Book', icon: 'wB' },
  { path: 'openings', label: 'Openings', icon: 'wQ' },
  { sec: 'Practise' },
  { path: 'endgames', label: 'Endgame Trainer', icon: 'wK' },
  { path: 'puzzles', label: 'Puzzles', icon: 'wN' },
  { path: 'safety', label: 'Blunder Check', icon: 'bP' },
  { path: 'calc', label: 'Calculation Gym', icon: 'bK' },
  { path: 'vision', label: 'Board Vision', icon: 'bB' },
  { path: 'spar', label: 'Sparring', icon: 'bN' },
  { sec: 'Review' },
  { path: 'profile', label: 'Profile', icon: 'wK' },
  { path: 'mistakes', label: 'My Mistakes', icon: 'bQ' },
  { path: 'games', label: 'My Games', icon: 'wR' },
  { path: 'sources', label: 'Sources', icon: 'bR' },
];

const routes = {
  '': () => import('./views/home.js'),
  book: () => import('./views/book.js'),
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
  login: () => import('./views/login.js'),
  signup: () => import('./views/signup.js'),
  games: () => import('./views/games.js'),
  sources: () => import('./views/sources.js'),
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
      h('img', { src: `img/pieces/${it.icon}.svg`, alt: '' }), it.label));
  }
  const s = streak();
  const acct = store.get('acct.user', null);
  document.getElementById('sideFoot').innerHTML =
    `<b>${s}</b> day streak · <b>${Object.keys(store.get('book.read', {})).length}</b> chapters read<br>` +
    (acct ? `Logged in · <a href="#/profile">${esc(acct.email)}</a>` : `Progress is saved in this browser. <a href="#/login">Log in</a> · <a href="#/signup">Sign up</a>`);
}

function currentNav() { const n = location.hash.replace(/^#\/?/, '').split('/')[0]; return n === 'train' ? 'openings' : n === 'signup' || n === 'login' ? 'profile' : n; }

async function route() {
  const my = ++token;
  const parts = decodeURIComponent(location.hash.replace(/^#\/?/, '')).split('/');
  const name = routes[parts[0]] ? parts[0] : '';
  drawNav(name === 'train' ? 'openings' : name);
  toggleMenu(false);
  try { cleanup?.(); } catch { /* ignore */ }
  cleanup = null;
  main.innerHTML = '<div class="loading">Loading…</div>';
  window.scrollTo(0, 0);
  try {
    const mod = await routes[name]();
    if (my !== token) return;
    main.textContent = '';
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
store.onChange(() => drawNav((location.hash.replace(/^#\/?/, '').split('/')[0]) || ''));

// ---- phone menu: a button in the bottom left corner opens a full-screen list, Home nearest the thumb
const MENU = [['sources', 'Sources'], ['profile', 'Profile'], ['games', 'My games'], ['mistakes', 'Mistakes'], ['vision', 'Vision'], ['spar', 'Sparring'],
  ['endgames', 'Endgames'], ['safety', 'Blunder check'], ['calc', 'Gym'], ['puzzles', 'Puzzles'], ['openings', 'Openings'], ['book', 'Book'], ['', 'Home']];
const menu = document.getElementById('menu'), fab = document.getElementById('fab');
function drawMenu() {
  const active = currentNav(), list = document.getElementById('menuList');
  list.textContent = '';
  MENU.forEach(([p, label], i) => list.append(h('a', { href: '#/' + p, class: p === active ? 'on' : '', style: { '--i': MENU.length - 1 - i }, ...(p === active ? { 'aria-current': 'page' } : {}) }, label)));
  const acct = document.getElementById('menuAcct'), inn = store.get('acct.user', null);
  acct.textContent = inn ? 'Account' : 'Log in';
  acct.href = inn ? '#/profile' : '#/login';
  const it = NAV.find(n => n.path === active);
  document.getElementById('topTitle').textContent = it && it.path ? it.label : '';
}
function toggleMenu(open = !document.body.classList.contains('menu-open')) {
  if (open) drawMenu();
  document.body.classList.toggle('menu-open', open);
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
// light / dark mode: the saved choice wins; without one, follow the system setting
const themeBtn = document.getElementById('themeBtn'), menuTheme = document.getElementById('menuTheme');
const mq = matchMedia('(prefers-color-scheme: light)');
const saved = () => { try { return localStorage.getItem('p1300.theme'); } catch { return null; } };
function setTheme(t) {
  document.documentElement.dataset.theme = t;
  themeBtn.textContent = menuTheme.textContent = t === 'light' ? '☾  Dark mode' : '☀  Light mode';
  themeBtn.title = `Switch to ${t === 'light' ? 'dark' : 'light'} mode`;
}
setTheme(document.documentElement.dataset.theme || (mq.matches ? 'light' : 'dark'));
for (const b of [themeBtn, menuTheme]) b.addEventListener('click', () => {
  const t = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  try { localStorage.setItem('p1300.theme', t); } catch { /* private mode */ }
  setTheme(t);
});
mq.addEventListener?.('change', e => { if (!saved()) setTheme(e.matches ? 'light' : 'dark'); });
route();

// ---- accounts: restore the session on load, follow log-in / log-out, save progress now and then
import('./auth.js').then(async auth => {
  if (!auth.configured()) return;
  const hasSession = !!localStorage.getItem('p1300.auth') || /[?&]code=/.test(location.search);
  if (hasSession) await auth.client();
  if (/[?&]code=/.test(location.search)) history.replaceState(null, '', location.pathname + location.hash);
  window.addEventListener('p1300-account', () => drawNav(currentNav()));
  drawNav(currentNav());
  let timer = null;
  store.onChange(() => {
    if (!store.get('acct.user', null) || timer) return;
    timer = setTimeout(async () => { timer = null; try { await auth.pushProgress(); } catch { /* offline: try again on the next change */ } }, 3 * 60 * 1000);
  });
});
