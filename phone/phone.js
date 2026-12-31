// The first screens of the phone app: a welcome, seven questions, the plan they make, what the app does, the account.
// A working mock-up: nothing is linked to it and nothing typed here is sent or kept after the tab closes.
import { h } from '../js/util.js';
import { Chess } from '../vendor/chess.js';
import { Board } from '../js/board.js';
import { mascot } from '../js/mascot.js';
import { QUESTIONS, testFor, makePlan, DAYS } from './plan.js';

const screen = document.getElementById('screen');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FLOW = ['welcome', ...QUESTIONS.map(q => q.id), 'building', 'week', 'inside', 'signup', 'mail', 'ready'];
const ALL = [...FLOW, 'login', 'forgot'];

// ---------------------------------------------------------------- answers (this tab only; never a password)
const KEEP = 'chessora.phone';
let a = {};
try { a = JSON.parse(sessionStorage.getItem(KEEP)) || {}; } catch { /* storage blocked */ }
const set = (k, v) => { a[k] = v; try { sessionStorage.setItem(KEEP, JSON.stringify(a)); } catch { /* storage blocked */ } };

// ---------------------------------------------------------------- small parts
let run = 0, now = null;
const wait = (ms, my = run) => new Promise(ok => setTimeout(() => my === run && ok(), calm ? Math.min(ms, 60) : ms));
const btn = (text, onclick, cls = '') => h('button', { type: 'button', class: 'p-btn ' + cls, onclick }, text);
const link = (text, onclick) => h('button', { type: 'button', class: 'p-link', onclick }, text);
const icon = (name, cls = '') => h('img', { class: cls, src: `img/icons/${name}.svg`, alt: '' });
const title = (text, cls = '') => h('h1', { class: cls, tabindex: '-1' }, text);
const thumb = (...kids) => h('div', { class: 'p-thumb' }, kids);
const forName = (before, after = '') => (a.name ? `${before}, ${a.name}${after}` : before + after);

const go = to => { location.hash = to; };
const next = () => go(FLOW[FLOW.indexOf(now) + 1]);
const before = () => ({ login: 'welcome', forgot: 'login', week: 'minutes', mail: 'signup' }[now] || FLOW[FLOW.indexOf(now) - 1]);
const top = (progress = null) => h('header', { class: 'p-top' },
  h('button', { type: 'button', class: 'p-back', 'aria-label': 'Back', onclick: () => go(before()), html: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>' }),
  // the questions are a row of squares, and the knight stands on the one you are at
  progress === null ? null : h('div', { class: 'p-row', role: 'progressbar', 'aria-label': 'Question', 'aria-valuemin': 1, 'aria-valuemax': QUESTIONS.length, 'aria-valuenow': progress + 1 },
    QUESTIONS.map((_, i) => h('i', { class: i < progress ? 'was' : i === progress ? 'at' : '' }))));

/** The knight and what he says. */
function talker(text, face = 'happy') {
  const k = mascot({ size: 58, face }), p = h('p', { 'aria-live': 'polite' }, text);
  const say = (t, f) => { p.textContent = t; k.face(f); if (!calm) k.talk(Math.min(1600, t.length * 30)); };
  if (!calm) k.talk(Math.min(1600, text.length * 30));
  return { el: h('div', { class: 'p-says' }, k.el, p), say, knight: k };
}
const labelOf = (id, v) => (id === 'test' ? { found: 'Found it', missed: 'Not this time', skip: 'I skipped it' }[v] : QUESTIONS.find(q => q.id === id).options?.find(o => o[0] === v)?.[1] || v);

const WHY = { blunders: 'First we stop the pieces from falling off.', winning: 'First you learn to finish what you started.', openings: 'First we get you safely out of the opening.', ahead: 'First we train your eyes to look ahead.' };

// ---------------------------------------------------------------- the screens
const SCREENS = {
  welcome() {
    const belt = [['puzzles', 'Puzzles', 'Always at your level'], ['gamereview', 'Your games', 'See where it went wrong'], ['openings', 'Openings', 'And why each move'], ['endgames', 'Endgames', 'Win what is won'], ['spar', 'Sparring', 'A bot that plays your lines'], ['streak', 'Streak', 'A little every day']];
    const card = ([i, t, x], hide) => h('li', { 'aria-hidden': hide || null }, icon(i), h('b', null, t), h('span', null, x));
    return [
      h('div', { class: 'w-scene', 'aria-hidden': 'true' }, h('div', { class: 'w-light' }), h('div', { class: 'w-floor' }, h('i')), h('div', { class: 'w-knight' }, h('img', { src: 'phone/knight.webp', alt: '' }))),
      h('div', { class: 'w-brand' }, h('img', { src: 'img/logo.png', alt: '' }), 'Chessora'),
      h('div', { class: 'w-body' }, title('Stop giving your pieces away.'),
        h('p', null, 'Answer seven quick questions and get a training week made for you. ', h('strong', { class: 'p-free' }, 'It’s free.'))),
      h('div', { class: 'w-belt' }, h('ul', null, belt.map(c => card(c)), calm ? null : belt.map(c => card(c, 'true')))),
      thumb(btn('Let’s get started', next), link('I already have an account', () => go('login')))];
  },

  building() {
    const p = makePlan(a), days = p.week.flatMap((d, i) => (d ? [DAYS[i].slice(0, 3)] : []));
    const steps = [
      ['Setting your level', { new: 'From the very beginning', rules: 'Short lines, clear positions', plays: 'Puzzles that make you think', club: 'Straight to the hard ones' }[a.level || 'plays']],
      ['Choosing what to train first', p.focus.join(' and ')],
      ['Picking your first lesson', p.lesson],
      [p.online ? 'Making room for your own games' : 'Finding you an opponent', p.online ? `From ${labelOf('place', a.place)}` : 'The Chessora bot, at your strength'],
      ['Setting the clock', `${days.length === 7 ? 'Every day' : days.join(', ')}. Up to ${a.minutes || 20} minutes`]];
    const rows = steps.map(([t, x]) => h('li', null, h('i'), h('div', null, h('b', null, t), h('span', null, x))));
    const k = mascot({ size: 44, face: 'think' });
    const list = h('ol', { class: 'b-steps' }, rows, h('div', { class: 'b-knight' }, k.el));
    const head = title(forName('Getting your week ready', '.'));
    (async () => {
      const my = run; await wait(500);
      for (const [i, r] of rows.entries()) {
        list.style.setProperty('--at', i); k.el.classList.remove('jump'); void k.el.offsetWidth; k.el.classList.add('jump');
        await wait(420); r.classList.add('on'); await wait(720);
      }
      k.face('wow'); await wait(500);
      if (my === run) location.replace(location.href.split('#')[0] + '#week');
    })();
    return [h('div', { class: 'p-body b-body' }, head, list)];
  },

  week() {
    const p = makePlan(a), first = p.week.findIndex(Boolean);
    const shown = h('div', { class: 'k-day', id: 'day', role: 'tabpanel' });
    const tabs = p.week.map((d, i) => h('button', { type: 'button', role: 'tab', 'aria-controls': 'day', class: d ? 'train' : '', 'aria-label': `${DAYS[i]}, ${d ? d.min + ' minutes' : 'rest'}`, onclick: () => pick(i) }, h('span', null, DAYS[i][0]), h('i', null, d ? h('img', { src: 'img/pieces/staunty/wN.svg', alt: '' }) : null)));
    function pick(i) {
      const d = p.week[i];
      tabs.forEach((t, k) => t.setAttribute('aria-selected', String(k === i)));
      shown.replaceChildren(h('h2', null, DAYS[i], h('span', null, d ? `${d.min} min` : 'Rest')),
        d ? h('ul', null, d.tasks.map(t => h('li', null, icon(t.icon), h('div', null, h('b', null, t.name), h('span', null, t.text)), h('em', null, `${t.min} min`))))
          : h('p', null, 'No training today. Play a game for fun, or do nothing at all.'));
    }
    pick(first);
    const n = p.week.filter(Boolean).length;
    return [top(), h('div', { class: 'p-body' }, title(a.name ? `${a.name}, this is your week.` : 'This is your week.'),
      h('p', { class: 'p-lead' }, `${n === 7 ? 'A short session every day' : n + ' short sessions'}. ${WHY[a.goal || 'blunders']} `, h('strong', { class: 'p-free' }, 'All of it is free.')),
      h('div', { class: 'k-week', role: 'tablist', 'aria-label': 'Days' }, tabs), shown),
    thumb(btn('Looks good', next))];
  },

  inside() {
    const slides = [
      { t: 'Your games, explained', x: 'Pick a game from chess.com or Lichess. I show you the moves that cost you, and what to play instead.', fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', side: 'black', last: ['g8', 'f6'], badge: 'f6', arrows: [{ from: 'h5', to: 'f7', color: 'red' }] },
      { t: 'Your mistakes come back', x: 'As puzzles, a day later, then three, then a week. Until you stop making them.', fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', side: 'black', arrows: [{ from: 'g7', to: 'g6', color: 'green' }], marks: { g6: 'good' } },
      { t: 'Openings that make sense', x: '14 openings, 87 lines, and the reason behind every move. Then you play them from memory.', fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', arrows: [{ from: 'c4', to: 'f7', color: 'orange' }] },
      { t: 'Endgames you do not let slip', x: '26 endings against perfect defence. Every move is checked, so you know when the win was gone.', fen: '8/3KP1k1/8/8/8/8/8/8 w - - 0 1', arrows: [{ from: 'e7', to: 'e8', color: 'green' }], marks: { e8: 'hint' } }];
    const dots = slides.map(() => h('i')), main = btn('Next', () => (at < slides.length - 1 ? cards[at + 1].scrollIntoView({ behavior: calm ? 'auto' : 'smooth', inline: 'start', block: 'nearest' }) : next()));
    let at = 0;
    const cards = slides.map(s => {
      const box = h('div', { class: 'i-board' }), b = new Board(box, { wrap: false, coords: false, fen: s.fen, orientation: s.side || 'white' });
      b.setLastMove(s.last || null); b.setMarks(s.marks); b.setArrows(s.arrows);
      if (s.badge) { const [x, y] = b.xy(s.badge); b.root.append(h('span', { class: 'i-badge', style: { left: (x + 1) * 12.5 + '%', top: y * 12.5 + '%' } }, '??')); }
      return h('section', null, box, h('h2', null, s.t), h('p', null, s.x));
    });
    const mark = i => { at = i; dots.forEach((d, k) => d.classList.toggle('on', k === i)); main.textContent = i === slides.length - 1 ? 'Save my week' : 'Next'; };
    const rail = h('div', { class: 'i-rail', tabindex: '0', 'aria-label': 'What the app does', onscroll: () => { const i = Math.round(rail.scrollLeft / rail.clientWidth); if (i !== at) mark(i); } }, cards);
    mark(0);
    return [top(), h('div', { class: 'p-body i-body' }, h('h1', { class: 'p-sr', tabindex: '-1' }, 'What is inside'), rail, h('div', { class: 'i-dots', 'aria-hidden': 'true' }, dots)), thumb(main)];
  },

  signup() {
    return account({ head: a.name ? `Save your week, ${a.name}.` : 'Save your week.', lead: ['Your week, your mistakes and your streak, on every device. ', h('strong', { class: 'p-free' }, 'Free, no card needed.')], fields: ['email', 'new'], go: 'Create my free account',
      done: () => go('mail'), alt: ['I already have an account', () => go('login')] });
  },
  login() {
    return account({ head: 'Welcome back.', lead: 'Your streak has been waiting for you.', fields: ['email', 'password'], go: 'Log in', done: () => go('ready'), extra: ['Forgot your password?', () => go('forgot')], alt: ['I am new here', () => go('welcome')] });
  },
  forgot() {
    return account({ head: 'Forgot your password?', lead: 'It happens. We send you a link to choose a new one.', fields: ['email'], go: 'Send the link', done: () => go('mail') });
  },
  mail() {
    const t = talker('It can take a minute. Look in the spam folder too.', 'calm');
    return [top(), h('div', { class: 'p-body' }, title('Check your email.'), h('p', { class: 'p-lead' }, a.email ? `We sent a link to ${a.email}. Tap it and you are in.` : 'We sent you a link. Tap it and you are in.'), t.el),
      thumb(btn('I tapped the link', () => go('ready')), link('Send it again', () => t.say('Sent again. Third square from the top.', 'happy')))];
  },
  ready() {
    const k = mascot({ size: 150, face: 'happy' });
    if (!calm) k.el.classList.add('jump');
    return [h('div', { class: 'r-dark', 'aria-hidden': 'true' }), h('div', { class: 'r-body' }, k.el,
      h('div', { class: 'r-card' }, title(a.name ? `Come in, ${a.name}!` : 'Come in!'), h('p', null, 'I will show you around. It takes half a minute.'), h('p', { class: 'r-note' }, 'In the app, the knight’s tour starts here.'), btn('See it from the start', () => { a = {}; try { sessionStorage.removeItem(KEEP); } catch { /* storage blocked */ } go('welcome'); })))];
  },
};

/** Email and password screens. The fields are checked, never sent. */
function account({ head, lead, fields, go: goText, done, extra, alt }) {
  const err = h('p', { class: 'p-err', role: 'alert' }), inputs = {};
  const row = {
    email: () => h('label', { for: 'email' }, 'Email', inputs.email = h('input', { id: 'email', type: 'email', autocomplete: 'email', inputmode: 'email', autocapitalize: 'none', enterkeyhint: 'next', value: a.email || '' })),
    password: (kind = 'current-password') => {
      const eye = h('button', { type: 'button', class: 'p-eye', onclick: () => { const see = inputs.password.type === 'password'; inputs.password.type = see ? 'text' : 'password'; eye.textContent = see ? 'Hide' : 'Show'; } }, 'Show');
      return h('div', { class: 'p-pw' }, h('label', { for: 'password' }, 'Password', inputs.password = h('input', { id: 'password', type: 'password', autocomplete: kind, enterkeyhint: 'go', placeholder: kind === 'new-password' ? 'At least 8 characters' : '' })), eye);
    },
    new: () => row.password('new-password'),
  };
  const form = h('form', { novalidate: true, id: 'f', onsubmit: e => {
    e.preventDefault();
    const bad = !/^\S+@\S+\.\S+$/.test(inputs.email.value.trim()) ? ['email', 'That email does not look right.'] : inputs.password && inputs.password.value.length < (fields.includes('new') ? 8 : 1) ? ['password', fields.includes('new') ? 'Use at least 8 characters.' : 'Type your password.'] : null;
    Object.values(inputs).forEach(i => i.removeAttribute('aria-invalid'));
    err.textContent = bad ? bad[1] : '';
    if (bad) { inputs[bad[0]].setAttribute('aria-invalid', 'true'); inputs[bad[0]].focus(); return; }
    set('email', inputs.email.value.trim()); done();
  } }, fields.map(f => row[f]()), err, extra ? link(...extra) : null);
  return [top(), h('div', { class: 'p-body' }, title(head), h('p', { class: 'p-lead' }, lead), form), thumb(h('button', { type: 'submit', form: 'f', class: 'p-btn' }, goText), alt ? link(...alt) : null)];
}

// ---------------------------------------------------------------- the questions
function question(q, n) {
  const prev = QUESTIONS[n - 1], said = prev && a[prev.id] ? h('p', { class: 'p-me' }, labelOf(prev.id, a[prev.id])) : null;
  const t = talker(q.react(a)), body = h('div', { class: 'p-body' }, said, t.el, title(q.ask));
  const parts = [top(n), body];
  if (q.id === 'name') {
    const ok = btn('Continue', () => form.requestSubmit());
    const input = h('input', { id: 'name', type: 'text', maxlength: 30, autocomplete: 'given-name', autocapitalize: 'words', enterkeyhint: 'next', placeholder: 'Your first name', 'aria-label': 'Your first name', value: a.name || '', oninput: () => { ok.disabled = !input.value.trim(); } });
    const form = h('form', { novalidate: true, onsubmit: e => { e.preventDefault(); if (input.value.trim()) { set('name', input.value.trim()); next(); } } }, input);
    ok.disabled = !input.value.trim();
    body.append(form); parts.push(thumb(ok));
  } else if (q.id === 'test') board(q, body, t, parts);
  else {
    let picked = false;
    body.append(h('div', { class: 'p-answers' }, q.options.map(([v, label, note]) => h('button', { type: 'button', 'aria-pressed': String(a[q.id] === v), onclick: async e => {
      if (picked) return; picked = true;
      body.querySelectorAll('.p-answers button').forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
      set(q.id, v); await wait(330); next();
    } }, h('i', null, h('img', { src: 'img/pieces/staunty/wN.svg', alt: '' })), h('span', null, h('b', null, label), note)))));
  }
  return parts;
}

/** One position to play, one try. */
function board(q, body, t, parts) {
  const z = testFor(a), box = h('div', { class: 'p-board' }), game = new Chess(z.fen);
  const b = new Board(box, { wrap: false, coords: false, fen: z.fen });
  const ok = btn('Continue', next), skip = link('Skip this one', () => { set('test', 'skip'); next(); });
  const foot = thumb(skip); let at = 0;
  const end = (result, text, face) => { b.disableMoves(); set('test', result); t.say(text, face); foot.replaceChildren(ok); };
  b.enableMoves(game, { color: 'w', onMove: async m => {
    const my = run;
    if (m.from + m.to !== z.moves[at] && !game.isCheckmate()) {
      b.setMoveColor('none'); b.mark(m.to, 'bad'); await wait(700);
      game.undo(); b.clearMarks(); b.sync(null);
      const w = z.moves[at]; b.setArrows([{ from: w.slice(0, 2), to: w.slice(2), color: 'green' }]);
      return end('missed', z.wrong, 'calm');
    }
    if (game.isCheckmate()) { b.mark(m.to, 'good'); return end('found', z.right, 'wow'); }
    b.setMoveColor('none'); t.say('Yes! And now?', 'happy'); await wait(550);
    if (my !== run) return;
    const r = z.moves[at + 1]; at += 2; game.move({ from: r.slice(0, 2), to: r.slice(2) });
    b.sync([r.slice(0, 2), r.slice(2)]); b.setMoveColor('w');
  } });
  body.append(h('p', { class: 'p-lead' }, z.hint), box); parts.push(foot);
}

// ---------------------------------------------------------------- moving between them
function show() {
  const id = ALL.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'welcome';
  const back = now && FLOW.indexOf(id) < FLOW.indexOf(now);
  run++; now = id;
  const n = QUESTIONS.findIndex(q => q.id === id);
  const parts = n >= 0 ? question(QUESTIONS[n], n) : SCREENS[id]();
  screen.className = `s-${id} ${back ? 'from-left' : 'from-right'}`;
  screen.replaceChildren(...parts.filter(Boolean));
  screen.scrollTop = 0;
  screen.querySelector('h1')?.focus({ preventScroll: true });
}
addEventListener('hashchange', show);
show();
