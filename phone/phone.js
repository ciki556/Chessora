// The first screens of the phone app: a welcome, six questions, what the training starts with, what the app does, the account.
// A working mock-up: nothing is linked to it and nothing typed here is sent or kept after the tab closes.
import { h } from '../js/util.js';
import { Chess } from '../vendor/chess.js';
import { Board } from '../js/board.js';
import { mascot } from '../js/mascot.js';
import * as fx from '../js/fx.js';
import { mateScene } from '../js/mate.js';
import { belt } from './belt.js';
import { QUESTIONS, testFor, makePlan, firstGoal, figureFor } from './plan.js';

const screen = document.getElementById('screen'), phone = document.getElementById('phone');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FLOW = ['welcome', ...QUESTIONS.map(q => q.id), 'building', 'start', 'inside', 'signup', 'mail', 'ready'];
const ALL = [...FLOW, 'login', 'forgot'];

// ---------------------------------------------------------------- answers (this tab only; never a password)
const KEEP = 'chessora.phone';
let a = {};
try { a = JSON.parse(sessionStorage.getItem(KEEP)) || {}; } catch { /* storage blocked */ }
// answers kept from before a question took more than one
for (const q of QUESTIONS) if (q.many && a[q.id] && !Array.isArray(a[q.id])) a[q.id] = [a[q.id]];
const set = (k, v) => { a[k] = v; try { sessionStorage.setItem(KEEP, JSON.stringify(a)); } catch { /* storage blocked */ } };

// ---------------------------------------------------------------- small parts
let run = 0, now = null, leave = null;   // leave: what the open screen has to stop
const wait = (ms, my = run) => new Promise(ok => setTimeout(() => my === run && ok(), calm ? Math.min(ms, 60) : ms));
const btn = (text, onclick, cls = '') => h('button', { type: 'button', class: 'p-btn ' + cls, onclick }, text);
const link = (text, onclick) => h('button', { type: 'button', class: 'p-link', onclick }, text);
const icon = (name, cls = '') => h('img', { class: cls, src: `img/icons/${name}.svg`, alt: '' });
const title = (text, cls = '') => h('h1', { class: cls, tabindex: '-1' }, text);
const thumb = (...kids) => h('div', { class: 'p-thumb' }, kids);
const forName = (before, after = '') => (a.name ? `${before}, ${a.name}${after}` : before + after);

const go = to => { location.hash = to; };
const next = () => go(FLOW[FLOW.indexOf(now) + 1]);
const before = () => ({ login: 'welcome', forgot: 'login', start: 'rating', mail: 'signup' }[now] || FLOW[FLOW.indexOf(now) - 1]);
const top = (progress = null) => h('header', { class: 'p-top' },
  h('button', { type: 'button', class: 'p-back', 'aria-label': 'Back', onclick: () => go(before()), html: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>' }),
  progress === null ? null : row(progress));

// The questions are a row of squares, and the knight hops along it to the one you are at.
let stood = 0;
function row(at) {
  const knight = h('b', null, h('img', { src: 'img/pieces/staunty/wN.svg', alt: '' })), from = stood; stood = at;
  const el = h('div', { class: 'p-row', style: { '--n': QUESTIONS.length, '--at': at }, role: 'progressbar', 'aria-label': 'Question', 'aria-valuemin': 1, 'aria-valuemax': QUESTIONS.length, 'aria-valuenow': at + 1 },
    QUESTIONS.map((_, i) => h('i', { class: i < at ? 'was' : '' })), knight);
  if (from !== at) {
    const x = (from - at) * 100;
    fx.anim(knight, [{ transform: `translate(${x}%, 0)` }, { transform: `translate(${x / 2}%, -16px) rotate(${from < at ? 10 : -10}deg)`, offset: .5 }, { transform: 'none' }], { duration: 380, delay: 120, easing: 'ease-in-out', fill: 'backwards' });
    fx.play('hopDown', { i: at, delay: 440 });
  }
  return el;
}

/** The knight and what he says. */
function talker(text, face = 'happy') {
  const k = mascot({ size: 58, face }), p = h('p', { 'aria-live': 'polite' }, text);
  const pop = () => fx.anim(p, [{ transform: 'scale(.5)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: fx.SPRING, fill: 'backwards' });
  const say = (t, f) => { p.textContent = t; pop(); k.face(f); if (!calm) k.talk(Math.min(1600, t.length * 30)); };
  pop(); if (!calm) k.talk(Math.min(1600, text.length * 30));
  return { el: h('div', { class: 'p-says' }, k.el, p), say, knight: k };
}
// several answers: the first one, and how many more
const labelOf = (id, v) => (Array.isArray(v) ? labelOf(id, v[0]) + (v.length > 1 ? `, and ${v.length - 1} more` : '') : id === 'test' ? { found: 'Found it', missed: 'Not this time', skip: 'I skipped it' }[v] : QUESTIONS.find(q => q.id === id).options?.find(o => o[0] === v)?.[1] || v);
const COLORS = ['#edd6b0', '#b88762', '#ee6a2c', '#e7b84a'];
const burst = (el, n, up = 120) => { const r = el.getBoundingClientRect(); fx.emit(phone, fx.chips(r.left + r.width / 2, r.bottom, n, { speed: 260, up, colors: COLORS })); };

const WHY = { blunders: 'First we stop the pieces from falling off.', winning: 'First you learn to finish what you started.', openings: 'First we get you safely out of the opening.', ahead: 'First we train your eyes to look ahead.' };

// ---------------------------------------------------------------- the screens
const SCREENS = {
  welcome() {
    const k = mascot({ size: 250, face: 'happy' }), b = belt(calm);
    leave = b.stop;
    return [
      h('div', { class: 'w-scene', 'aria-hidden': 'true' }, h('div', { class: 'w-light' }), h('div', { class: 'w-floor' }, h('i')), b.el, h('div', { class: 'w-knight' }, k.el)),
      h('div', { class: 'w-brand' }, h('img', { src: 'img/logo.png', alt: '' }), 'Chessora'),
      h('div', { class: 'w-body' }, title('Stop giving your pieces away.'),
        h('p', null, 'Answer six quick questions and I’ll set up your training. ', h('strong', { class: 'p-free' }, 'It’s free.'))),
      thumb(btn('Let’s get started', next), link('I already have an account', () => go('login')))];
  },

  building() {
    const p = makePlan(a);
    const steps = [
      ['Setting your level', { new: 'From the very beginning', rules: 'Short lines, clear positions', plays: 'Puzzles that make you think', club: 'Straight to the hard ones' }[a.level || 'plays']],
      ['Choosing what to train first', p.focus.join(', ')],
      ['Picking your first lesson', p.lesson],
      p.sites ? ['Adding your own games', `From ${p.sites}`] : ['Finding you an opponent', 'The Chessora bot, at your strength']];
    if (a.rating) steps.push(['Writing down your goal', String(a.rating)]);
    const rows = steps.map(([t, x]) => h('li', null, h('i'), h('div', null, h('b', null, t), h('span', null, x))));
    const k = mascot({ size: 44, face: 'think' });
    const list = h('ol', { class: 'b-steps' }, rows, h('div', { class: 'b-knight' }, k.el));
    (async () => {
      const my = run; await wait(500);
      for (const [i, r] of rows.entries()) {
        list.style.setProperty('--at', i);
        fx.anim(k.el, [{ transform: 'none' }, { transform: 'translateY(-24px) rotate(-7deg)', offset: .45 }, { transform: 'scale(1.12, .84)', offset: .8 }, { transform: 'none' }], { duration: 500 });
        await wait(390); fx.play('hopDown', { i: i * 2 }); r.classList.add('on'); await wait(720);
      }
      k.face('wow'); fx.play('arrive'); burst(rows.at(-1).firstChild, 30); await wait(750);
      if (my === run) location.replace(location.href.split('#')[0] + '#start');
    })();
    return [h('div', { class: 'p-body b-body' }, title(forName('Setting up your training', '.')), list)];
  },

  start() {
    const [first, ...rest] = makePlan(a).steps;
    const items = [h('div', { class: 'k-first' }, icon(first.icon), h('div', null, h('h2', null, first.name), h('p', null, first.text))),
      ...rest.map(s => h('div', { class: 'k-then' }, h('i', null, icon(s.icon)), h('div', null, h('b', null, s.name), h('span', null, s.text))))];
    items.forEach((el, i) => fx.anim(el, [{ transform: 'translateY(22px) scale(.94)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: 150 + i * 110, easing: fx.SPRING, fill: 'backwards' }));
    items.forEach((_, i) => fx.play('tick', { delay: 180 + i * 110 }));
    return [top(), h('div', { class: 'p-body' }, title(a.name ? `${a.name}, we start here.` : 'We start here.'),
      h('p', { class: 'p-lead' }, WHY[a.goal?.[0] || 'blunders'], h('span', { class: 'k-goal' }, a.rating ? `Your goal: ${a.rating}. ` : '', h('strong', { class: 'p-free' }, 'All of it is free.'))), h('div', { class: 'k-path' }, items)),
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
    const mark = i => { at = i; dots.forEach((d, k) => d.classList.toggle('on', k === i)); main.textContent = i === slides.length - 1 ? 'Create my account' : 'Next'; };
    const rail = h('div', { class: 'i-rail', tabindex: '0', 'aria-label': 'What the app does', onscroll: () => { const i = Math.round(rail.scrollLeft / rail.clientWidth); if (i !== at) mark(i); } }, cards);
    mark(0);
    return [top(), h('div', { class: 'p-body i-body' }, h('h1', { class: 'p-sr', tabindex: '-1' }, 'What is inside'), rail, h('div', { class: 'i-dots', 'aria-hidden': 'true' }, dots)), thumb(main)];
  },

  signup() {
    return account({ head: a.name ? `Make it yours, ${a.name}.` : 'Make it yours.', lead: ['Your training, your mistakes and your streak, on every device. ', h('strong', { class: 'p-free' }, 'No card needed.')], fields: ['email', 'new'], go: 'Create my free account',
      done: () => go('mail'), alt: ['I already have an account', () => go('login')], knight: { says: 'It’s 100% free!' } });
  },
  login() {
    return account({ head: 'Welcome back.', lead: 'Your streak has been waiting for you.', fields: ['email', 'password'], go: 'Log in', done: () => go('ready'), extra: ['Forgot your password?', () => go('forgot')], alt: ['I am new here', () => go('welcome')], knight: true });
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
    fx.play('arrive', { delay: 150 });
    if (!calm) k.el.classList.add('jump');
    return [h('div', { class: 'r-dark', 'aria-hidden': 'true' }), h('div', { class: 'r-body' }, k.el,
      h('div', { class: 'r-card' }, title(a.name ? `Come in, ${a.name}!` : 'Come in!'), h('p', null, 'I will show you around. It takes half a minute.'), h('p', { class: 'r-note' }, 'In the app, the knight’s tour starts here.'), btn('See it from the start', () => { a = {}; try { sessionStorage.removeItem(KEEP); } catch { /* storage blocked */ } go('welcome'); })))];
  },
};

/** The knight jumps in from the side and lands on the button, which gives way under him. says: what he says once he is there. */
function jumpOnto(button, says) {
  const k = mascot({ size: 78, face: 'wow' }), hop = h('div', null, k.el), el = h('div', { class: 'a-knight', 'aria-hidden': 'true' }, hop), bubble = says ? h('p', { class: 'a-says' }, says) : null, box = h('div', { class: 'a-seat' + (says ? ' talks' : '') }, bubble, el, button), my = run;
  (async () => {
    if (calm) { k.face('happy'); return; }
    el.style.visibility = 'hidden'; if (bubble) bubble.style.opacity = 0; await new Promise(ok => setTimeout(ok, 420)); if (my !== run) return;
    el.style.visibility = ''; fx.play('hop');
    fx.anim(el, [{ transform: 'translateX(260px)' }, { transform: 'none' }], { duration: 640, easing: 'linear' });
    await fx.anim(hop, [{ transform: 'translateY(-60px) rotate(22deg)', easing: 'cubic-bezier(.2, .6, .5, 1)' }, { transform: 'translateY(-215px) rotate(6deg)', offset: .46, easing: 'cubic-bezier(.5, 0, .9, .5)' }, { transform: 'rotate(-5deg)' }], { duration: 640 });
    if (my !== run) return;
    fx.play('arrive'); fx.buzz(20); burst(el, 26, 160); k.face('happy');
    fx.anim(box, [{ transform: 'none' }, { transform: 'translateY(7px)', offset: .25 }, { transform: 'translateY(-3px)', offset: .6 }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
    fx.anim(hop, [{ transform: 'scale(1.22, .72)' }, { transform: 'translateY(-26px) scale(.95, 1.06)', offset: .4 }, { transform: 'scale(1.08, .9)', offset: .75 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
    if (!bubble) return;
    await wait(420, my); bubble.style.opacity = ''; k.talk(1100); fx.play('step');
    fx.anim(bubble, [{ transform: 'scale(0)' }, { transform: 'none' }], { duration: 340, easing: fx.SPRING });
  })();
  return { box, knight: k };
}

/** Email and password screens. The fields are checked, never sent. */
function account({ head, lead, fields, go: goText, done, extra, alt, knight }) {
  const submit = h('button', { type: 'submit', form: 'f', class: 'p-btn' }, goText), on = knight ? jumpOnto(submit, knight.says) : null;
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
    if (submit.getAttribute('aria-busy')) return;
    const bad = !/^\S+@\S+\.\S+$/.test(inputs.email.value.trim()) ? ['email', 'That email does not look right.'] : inputs.password && inputs.password.value.length < (fields.includes('new') ? 8 : 1) ? ['password', fields.includes('new') ? 'Use at least 8 characters.' : 'Type your password.'] : null;
    Object.values(inputs).forEach(i => i.removeAttribute('aria-invalid'));
    err.textContent = bad ? bad[1] : '';
    if (bad) { inputs[bad[0]].setAttribute('aria-invalid', 'true'); inputs[bad[0]].focus(); fx.shake(inputs[bad[0]]); fx.play('wrong'); on?.knight.face('worried'); return; }
    set('email', inputs.email.value.trim()); on?.knight.face('happy');
    const my = run, w = fx.working(submit);
    setTimeout(() => { if (my !== run) return; w.done('Done', 0); on?.knight.face('wow'); on?.knight.talk(500); setTimeout(() => my === run && done(), 750); }, 900);   // here the app talks to the server
  } }, fields.map(f => row[f]()), err, extra ? link(...extra) : null);
  return [top(), h('div', { class: 'p-body' }, title(head), h('p', { class: 'p-lead' }, lead), form), thumb(on ? on.box : submit, alt ? link(...alt) : null)];
}

// ---------------------------------------------------------------- the questions
function question(q, n) {
  const prev = QUESTIONS[n - 1], said = prev && a[prev.id] ? h('p', { class: 'p-me' }, labelOf(prev.id, a[prev.id])) : null;
  const t = talker(q.react(a)), body = h('div', { class: 'p-body' }, said, t.el, title(q.ask));
  const parts = [top(n), body];
  if (said) fx.anim(said, [{ transform: 'translateY(40px) scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: fx.SPRING });
  if (q.id === 'name') {
    const ok = btn('Continue', () => form.requestSubmit());
    const input = h('input', { id: 'name', type: 'text', maxlength: 30, autocomplete: 'given-name', autocapitalize: 'words', enterkeyhint: 'next', placeholder: 'Your first name', 'aria-label': 'Your first name', value: a.name || '', oninput: () => { ok.disabled = !input.value.trim(); } });
    const form = h('form', { novalidate: true, onsubmit: e => { e.preventDefault(); if (input.value.trim()) { set('name', input.value.trim()); next(); } } }, input);
    ok.disabled = !input.value.trim();
    body.append(form); parts.push(thumb(ok));
  } else if (q.id === 'test') board(q, body, t, parts);
  else if (q.slider) slider(q, body, t, parts);
  else {
    let picked = false;
    const has = v => (q.many ? (a[q.id] || []).includes(v) : a[q.id] === v), ok = q.many ? btn('Continue', next) : null;
    const buttons = q.options.map(([v, label, note, figure]) => {
      const piece = h('img', { src: `img/pieces/staunty/w${figure || 'N'}.svg`, alt: '' });
      return h('button', { type: 'button', 'aria-pressed': 'false', class: figure ? 'figure' : '', onclick: async () => {
        if (picked) return;
        if (q.many) {
          // 'nowhere yet' does not go together with the others
          const was = a[q.id] || [], now = has(v) ? was.filter(x => x !== v) : v === 'none' ? [v] : [...was.filter(x => x !== 'none'), v];
          set(q.id, q.options.map(o => o[0]).filter(x => now.includes(x)));
        } else { picked = true; set(q.id, v); }
        draw();
        if (has(v)) {
          fx.play('move', { delay: figure ? 200 : 60 });
          fx.anim(piece, figure ? [{ transform: 'none' }, { transform: 'translateY(-16px) scale(1.12)', offset: .45 }, { transform: 'scale(1.14, .86)', offset: .75 }, { transform: 'none' }] : [{ transform: 'translate(-22px, -34px) scale(1.25)' }, { transform: 'scale(1.12, .88)', offset: .7 }, { transform: 'none' }], { duration: figure ? 380 : 280, easing: 'ease-out' });
        } else fx.play('tapSoft');
        if (!q.many) { await wait(520); next(); }
      } }, h('i', null, piece), h('span', null, h('b', null, label), note));
    });
    const draw = () => { buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(has(q.options[i][0])))); if (ok) ok.disabled = !(a[q.id] || []).length; };
    draw();
    if (q.many) { body.append(h('p', { class: 'p-lead' }, 'Pick all that fit.')); parts.push(thumb(ok)); }
    body.append(h('div', { class: 'p-answers' }, buttons));
  }
  return parts;
}

/** A number on a row of squares; the figure above it grows with the number. */
function slider(q, body, t, parts) {
  const { min, max, step } = q.slider, sites = (a.place || []).filter(p => p === 'chesscom' || p === 'lichess').map(p => labelOf('place', p));
  const pic = h('img', { alt: '' }), num = h('output', { for: 'slide' });
  const input = h('input', { id: 'slide', class: 'r-slide', type: 'range', min, max, step, value: a[q.id] || firstGoal(a), 'aria-label': q.ask, style: { '--n': (max - min) / step + 1 } });
  let figure = '';
  const draw = first => {
    const v = Number(input.value), f = figureFor(v);
    num.textContent = v; input.style.setProperty('--at', (v - min) / step);
    if (f !== figure) {
      figure = f; pic.src = `img/pieces/staunty/w${f}.svg`;
      if (!first) { t.knight.face(f === 'K' ? 'wow' : 'happy'); fx.play('move'); fx.anim(pic, [{ transform: 'translateY(-26px) scale(1.12)' }, { transform: 'scale(1.12, .86)', offset: .65 }, { transform: 'none' }], { duration: 320, easing: 'ease-out' }); }
    } else if (!first) fx.play('count');
  };
  input.addEventListener('input', () => { draw(); set(q.id, Number(input.value)); });
  draw(true);
  body.append(h('p', { class: 'p-lead' }, sites.length ? `Your goal on ${sites.join(' or ')}.` : 'An online rating, like on chess.com.'),
    h('div', { class: 'r-goal' }, pic, num), input, h('div', { class: 'r-ends', 'aria-hidden': 'true' }, h('span', null, min), h('span', null, max)));
  parts.push(thumb(btn('Continue', () => { set(q.id, Number(input.value)); next(); })));
}

/** One position to play, one try. */
function board(q, body, t, parts) {
  const z = testFor(a), box = h('div', { class: 'p-board' }), game = new Chess(z.fen);
  const b = new Board(box, { wrap: false, coords: false, fen: z.fen });
  const ok = btn('Continue', next), skip = link('Skip this one', () => { set('test', 'skip'); next(); });
  const foot = thumb(skip); let at = 0;
  b.scene = true;   // checkmate has its own animation
  const end = (result, text, face) => { b.disableMoves(); set('test', result); t.say(text, face); foot.replaceChildren(ok); };
  b.enableMoves(game, { color: 'w', onMove: async m => {
    const my = run;
    if (m.from + m.to !== z.moves[at] && !game.isCheckmate()) {
      b.setMoveColor('none'); fx.wrong(b, m.to); await wait(900);
      game.undo(); b.clearMarks(); b.sync(null);
      const w = z.moves[at]; b.setArrows([{ from: w.slice(0, 2), to: w.slice(2), color: 'green' }]);
      return end('missed', z.wrong, 'calm');
    }
    if (game.isCheckmate()) { b.disableMoves(); set('test', 'found'); foot.replaceChildren(ok); await mateScene(b, m, { style: 'spot', won: true }); if (my === run) end('found', z.right, 'wow'); return; }
    b.setMoveColor('none'); fx.right(b, m.to); t.say('Yes! And now?', 'happy'); await wait(750);
    if (my !== run) return;
    const r = z.moves[at + 1]; at += 2; game.move({ from: r.slice(0, 2), to: r.slice(2) });
    b.clearMarks(); b.sync([r.slice(0, 2), r.slice(2)]); b.setMoveColor('w');
  } });
  body.append(h('p', { class: 'p-lead' }, z.hint), box); parts.push(foot);
}

// ---------------------------------------------------------------- moving between them
function show() {
  const id = ALL.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'welcome';
  const back = now && FLOW.indexOf(id) < FLOW.indexOf(now);
  run++; now = id; leave?.(); leave = null;
  const n = QUESTIONS.findIndex(q => q.id === id);
  const parts = n >= 0 ? question(QUESTIONS[n], n) : SCREENS[id]();
  screen.className = `s-${id} ${back ? 'from-left' : 'from-right'}`;
  screen.replaceChildren(...parts.filter(Boolean));
  screen.scrollTop = 0;
  screen.querySelector('h1')?.focus({ preventScroll: true });
}
// the sound of every button (the answers have their own)
document.addEventListener('click', e => { const b = e.target.closest?.('.p-btn, .p-link, .p-back, .p-eye'); if (b && !b.disabled) fx.play(b.matches('.p-btn') ? 'tap' : 'tapSoft'); }, true);
addEventListener('hashchange', show);
show();
