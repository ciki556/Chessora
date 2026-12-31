import { REEL, RETURNS, TASKS, TRIO, REST } from './content.js';
import { startPuzzles } from './puzzle.js';
import { startGuide } from './guide.js';
import { lostForm } from './lostform.js';
import { store } from '../../js/store.js';

const $ = id => document.getElementById(id);
const shot = n => `assets/screens/${n}.webp`, piece = p => `assets/pieces/${p}.svg`;
$('lostForm').append(lostForm((site, user) => { location.href = `demo.html#${site}/${user}`; }));

/* ---- getting the app: browsers that can install it tell us with an event, the others get the steps ---- */
if (store.get('acct.user', null)) for (const a of [...document.querySelectorAll('[data-app]'), $('signup')]) { a.href = '../'; a.textContent = 'Open the app'; }
if (/iPhone|iPad/.test(navigator.userAgent)) { $('apk').hidden = true; $('signup').classList.remove('quiet'); }
let offer = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; $('install').hidden = false; $('apk').classList.add('quiet'); });
$('install').addEventListener('click', async () => { offer.prompt(); await offer.userChoice; offer = null; $('install').hidden = true; $('apk').classList.remove('quiet'); });


$('returns').innerHTML = RETURNS.map(d => `<li><b>${d}</b>day${d > 1 ? 's' : ''}</li>`).join('');
$('tasks').innerHTML = TASKS.map(([p, t, d, m]) => `<li><img src="${piece(p)}" alt=""><b>${t}</b><span>${d}</span><strong>${m}</strong></li>`).join('');
$('trio').innerHTML = TRIO.map(([s, t, d, alt]) => `<div><div class="pw"><div class="phone"><div class="glass"><img src="${shot(s)}" alt="${alt}" loading="lazy" width="900" height="1948"></div></div></div><h3>${t}</h3><p>${d}</p></div>`).join('');
$('rest').innerHTML = REST.map(([p, t, d]) => `<div><img src="${piece(p)}" alt=""><dt>${t}</dt><dd>${d}</dd></div>`).join('');
startPuzzles();
startGuide();

/* ---- the hero phone and the list next to it ---- */
const HOLD = 5200;                       // ms per screen
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hero = $('hero'), list = $('reel'), pause = $('pause');
let now = 0, spent = 0, paused = calm, visible = true, view = null, last = 0;

list.innerHTML = REEL.map(r => `<button type="button"><b>${r.name}</b><span>${r.line}</span><i></i></button>`).join('');
const tabs = [...list.children];
const flat = { show: r => { $('flat').querySelector('img').src = shot(r.screen); }, run() {} };

function show(i, byHand) {
  now = i; spent = 0;
  tabs.forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', String(k === i)); b.style.setProperty('--p', paused ? 1 : 0); });
  view?.show(REEL[i]);
  dispatchEvent(new Event('chessora-screen'));
  if (byHand) $('shows').textContent = 'On the phone: ' + REEL[i].alt;
}
function setPaused(v) { paused = v; pause.textContent = v ? 'Play' : 'Pause'; pause.setAttribute('aria-pressed', String(v)); tabs[now]?.style.setProperty('--p', v ? 1 : spent / HOLD); view?.run(!v && visible); }
tabs.forEach((b, i) => b.addEventListener('click', () => { show(i, true); }));
pause.addEventListener('click', () => { if (paused) spent = 0; setPaused(!paused); });
$('shows').setAttribute('aria-live', 'polite');
$('shows').textContent = 'On the phone: ' + REEL[0].alt;

const onScreen = new IntersectionObserver(e => { visible = e[0].isIntersecting; view?.run(!paused && visible); });
onScreen.observe(hero);
function tick(t) {
  const dt = Math.min(100, t - last); last = t;
  if (!paused && visible && view) {
    spent += dt;
    if (spent >= HOLD) show((now + 1) % REEL.length);
    tabs[now].style.setProperty('--p', spent / HOLD);
  }
  requestAnimationFrame(tick);
}

function useFlat() { hero.classList.remove('wait', 'is3d'); view = flat; show(now); }
hero.classList.add('wait');
setPaused(paused);
show(0);
requestAnimationFrame(tick);
import('./scene.js').then(m => m.createScene({ canvas: $('scene'), slot: $('slot'), hero, calm, src: shot, first: REEL[0], rest: REEL.slice(1), onLost: useFlat }))
  .then(v => { view = v; hero.classList.remove('wait'); hero.classList.add('is3d'); if (now) v.show(REEL[now]); v.run(!paused && visible); v.enter(); })
  .catch(e => { console.warn('3D phone not available, showing the flat one:', e.message); useFlat(); });
