// A live lesson: one board, the knight talks, shows moves and asks. Content: data/lessons.json (tools/build_lessons.mjs).
// The same page runs the puzzle stops and the "play it out" stops of the trail.
import { Chess } from '../../vendor/chess.js';
import { h, loadJSON, sleep, uciToMove, moveToUci, shuffle, pick } from '../util.js';
import { store } from '../store.js';
import * as fx from '../fx.js';
import { Board } from '../board.js';
import { talkingKnight } from '../talker.js';
import { canSpeak, voiceOn, openVoice } from '../voice.js';
import { PlaySession } from '../play.js';
import { streakInfo, streakLine, flame } from '../streak.js';
import { trail, loadLessons, finish } from '../trail.js';
import { loadBook } from './book.js';
import { videoButton } from '../videos.js';
import { choose, record, puzzleRating } from './puzzles.js';

const RIGHT = ['Right!', 'Exactly.', 'Well done.', 'That’s it.', 'Good eye.'];
const WRONG = ['Not quite.', 'Not that one.', 'Close, but no.'];

/** Puzzles near the pupil's level as steps of a lesson. */
function puzzleSteps(data, stop) {
  const used = {}, seen = store.get('pz.seen', {}), steps = [];
  for (let i = 0; i < stop.n; i++) {
    const p = choose(data.puzzles[stop.cat].filter(x => !used[x[0]]), puzzleRating() + (i - stop.n / 2) * 40, seen);
    used[p[0]] = 1;
    const c = new Chess(p[1]), [lead, ...rest] = p[2].split(' ');
    c.move(uciToMove(lead));
    const side = c.turn() === 'w' ? 'white' : 'black';
    const mv = rest.map(u => { const m = c.move(uciToMove(u)); return { u, s: m.san, f: c.fen() }; });
    steps.push({ k: 'move', fen: p[1], lead, mv, side, t: `Puzzle ${i + 1} of ${stop.n}. You are ${side === 'white' ? 'White' : 'Black'}.`, ok: `${mv.filter((_, j) => j % 2 === 0).map(m => m.s).join(', then ')}.`, hint: data.cats[stop.cat].desc, puzzle: p });
  }
  return steps;
}

export async function render(main, args) {
  const [book, data] = await Promise.all([loadBook(), loadLessons()]);
  const { nodes } = trail(book, data), i = nodes.findIndex(n => n.id === args[0]), node = nodes[i];
  if (!node || node.kind === 'go') { location.replace('#/book'); return null; }
  let steps = data.lessons[node.id];
  if (node.kind === 'puzzles') steps = puzzleSteps(await loadJSON('data/puzzles.json'), node.stop);

  let dead = false, run = 0, sheet = null, session = null, board = null, primary = null;
  const alive = r => !dead && r === run;
  const knight = talkingKnight({ size: 92 });
  const readHref = '#/book/' + node.ch.id;

  /* the bar on top */
  const fill = h('i'), bar = h('div', { class: 'bar', role: 'progressbar', 'aria-label': 'Lesson progress', 'aria-valuemin': 0, 'aria-valuemax': 100 }, fill);
  const voice = h('button', { type: 'button', class: 'ls-voice', onclick: () => { knight.hush(); sheet = openVoice(drawVoice); } });
  const drawVoice = () => { voice.textContent = voiceOn() ? 'Voice on' : 'Voice off'; voice.setAttribute('aria-label', voice.textContent + '. Choose a voice'); };
  drawVoice(); voice.hidden = !canSpeak;
  const stage = h('div', { class: 'ls-board' }), ask = h('div', { class: 'ls-ask' }), foot = h('div', { class: 'ls-foot' });
  const body = h('div', { class: 'ls-body' }, stage, h('div', { class: 'ls-side' }, knight.el, ask, foot));
  const page = h('div', { class: 'ls' }, h('div', { class: 'ls-top' }, h('a', { class: 'ls-x', href: '#/book', 'aria-label': 'Leave the lesson' }, '✕'), bar, voice,
    node.kind === 'lesson' ? h('a', { class: 'ls-read', href: readHref }, 'Read instead') : null), h('h1', { class: 'sr' }, node.title), body);
  main.append(page);
  const progress = x => { fill.style.width = 100 * x + '%'; bar.setAttribute('aria-valuenow', Math.round(100 * x)); };
  progress(0);

  const button = (text, fn, cls = '') => h('button', { type: 'button', class: 'btn ' + cls, onclick: fn }, text);
  function actions(...b) { foot.replaceChildren(...b.filter(Boolean)); primary = foot.querySelector('.btn:not(.sec):not(.ghost)'); }
  const mood = m => { page.dataset.mood = m || ''; };

  /* ---------------------------------------------------------------- the steps */
  const queue = (steps || []).map(s => ({ s })), asked = queue.filter(q => q.s.k !== 'say' && q.s.k !== 'demo').length;
  let at = -1, right = 0, sum = queue.length;

  function next() {
    at++; run++;
    if (at >= queue.length) return end();
    progress(at / sum);
    show(queue[at], run);
  }
  function put(s, animate = true) {
    board.disableMoves(); board.chess = null; board.onSquareClick = null; board.root.classList.remove('can-tap');
    const turned = board.orientation !== s.side;
    board.setOrientation(s.side);
    board.setPosition(s.fen, { animate: animate && !turned, lastMove: null });
    board.setArrows(s.arrows || []); board.setMarks(s.marks || {});
  }

  function show(q, r) {
    const { s } = q;
    mood(); ask.replaceChildren(); put(s);
    const title = q.again ? 'One more time' : '';
    if (s.k === 'say') { knight.say({ text: s.t, face: s.face || 'calm' }); actions(button('Continue', next)); return; }
    if (s.k === 'demo') { knight.say({ text: s.t, face: s.face || 'calm' }); actions(button('Show me', () => demo(s, r))); return; }

    // questions: count it as right only at the first try; what was missed comes back at the end
    let missed = false, over = false;
    const miss = () => { if (missed) return; missed = true; if (s.puzzle && !q.again) record(s.puzzle, node.stop.cat, false); if (!q.again) { queue.push({ s, again: true }); sum = queue.length; } };
    const good = landed => {
      over = true; mood('good');
      if (!landed) fx.play('right');
      if (!missed && !q.again) { right++; if (s.puzzle) record(s.puzzle, node.stop.cat, true); }
      knight.say({ title: pick(RIGHT), text: s.ok, face: 'happy' });
      actions(button('Continue', next));
      primary?.focus({ preventScroll: true });
    };
    knight.say({ title, text: s.t, face: s.face || 'think' });

    if (s.k === 'quiz') {
      actions();
      ask.replaceChildren(...shuffle(s.a.map((t, k) => [t, k === 0])).map(([t, ok]) => h('button', { type: 'button', class: 'ls-a', onclick: e => {
        if (over) return;
        const b = e.currentTarget;
        b.classList.add(ok ? 'ok' : 'no');
        if (ok) { ask.querySelectorAll('button').forEach(x => { x.disabled = true; }); good(); }
        else { b.disabled = true; miss(); mood('bad'); fx.play('wrong'); fx.shake(b); knight.say({ title: pick(WRONG), text: s.t, face: 'worried' }); }
      } }, t)));
      return;
    }
    if (s.k === 'tap') {
      const found = new Set(), many = s.sq.length > 1, left = h('span', { class: 'ls-n' });
      const count = () => { left.textContent = many ? `${found.size} of ${s.sq.length}` : ''; };
      const showAll = () => { miss(); for (const q of s.sq) { board.mark(q, 'good'); } good(); };
      count();
      board.root.classList.add('can-tap');
      board.onSquareClick = q => {
        if (over || found.has(q)) return;
        if (s.sq.includes(q)) { found.add(q); fx.right(board, q, { note: many ? found.size : null }); count(); if (found.size === s.sq.length) good(!many); return; }
        miss(); mood('bad'); fx.wrong(board, q);
        setTimeout(() => { if (alive(r) && !over) { board.mark(q, s.marks?.[q] || null); fx.stamp(board, null); } }, 700);
        knight.say({ title: pick(WRONG), text: s.hint, face: 'worried' });
      };
      actions(left, button('Show me', showAll, 'sec'));
      return;
    }
    yourMoves(s, r, { miss, good, missed: () => missed });
  }

  async function demo(s, r) {
    actions();
    put(s, false);
    await sleep(250);
    for (let j = 0; j < s.mv.length; j++) {
      if (!alive(r)) return;
      const m = s.mv[j];
      board.setPosition(m.f, { lastMove: [m.u.slice(0, 2), m.u.slice(2, 4)] });
      const last = j === s.mv.length - 1;
      if (m.c) knight.say({ title: m.s, text: m.c, face: s.face || 'calm' });
      if (last) break;
      if (m.c) await new Promise(go => actions(button('Next', go)));
      else await sleep(850);
      if (!alive(r)) return;
      actions();
    }
    actions(button('Continue', next), button('Again', () => demo(s, r), 'ghost'));
  }

  // the pupil plays; the replies come by themselves
  async function yourMoves(s, r, { miss, good, missed }) {
    const chess = new Chess(); chess.load(s.fen, { skipValidation: true });
    let j = 0, tries = 0;
    const helpBtn = button('Hint', () => help(), 'sec');
    const help = () => {
      tries++;
      if (tries === 1) { knight.say({ text: s.hint, face: 'think' }); helpBtn.textContent = 'Show me'; }
      else { miss(); const u = s.mv[j].u; board.setArrows([{ from: u.slice(0, 2), to: u.slice(2, 4), color: 'green' }]); }
    };
    actions(helpBtn);
    if (s.lead) {
      await sleep(600); if (!alive(r)) return;
      chess.move(uciToMove(s.lead));
      board.setPosition(chess.fen(), { lastMove: [s.lead.slice(0, 2), s.lead.slice(2, 4)] });
    }
    const me = chess.turn();
    board.enableMoves(chess, { color: me, onMove: async m => {
      const u = moveToUci(m), want = s.mv[j].u;
      const alt = j === 0 && s.alt?.includes(u);
      if (u !== want && !alt && !(chess.isCheckmate() && !s.line)) {
        miss(); mood('bad'); fx.wrong(board, m.to); board.setMoveColor('none');
        tries = Math.max(tries, 1); helpBtn.textContent = 'Show me';
        knight.say({ title: s.line ? 'That is not our line.' : pick(WRONG), text: s.hint, face: 'worried' });
        if (s.line) board.setArrows([{ from: want.slice(0, 2), to: want.slice(2, 4), color: 'green' }]);
        await sleep(650); if (!alive(r)) return;
        chess.undo(); board.clearMarks(); board.setPosition(chess.fen(), { lastMove: null }); board.setMoveColor(me);
        return;
      }
      mood(); board.setArrows([]); board.clearMarks();
      j++;
      const all = j >= s.mv.length || alt || chess.isCheckmate();
      if (all && s.puzzle) { board.mark(m.to, 'good'); fx.stamp(board, m.to, true); fx.hold(sleep(chess.isCheckmate() ? 720 : 220).then(() => (alive(r) ? fx.solved(board, m.to, { first: !missed() }) : null))); }
      else fx.right(board, m.to);
      if (all) { board.disableMoves(); good(true); return; }
      board.setMoveColor('none');
      await sleep(500); if (!alive(r)) return;
      const re = s.mv[j++];
      chess.move(uciToMove(re.u));
      board.clearMarks(); board.setPosition(chess.fen(), { lastMove: [re.u.slice(0, 2), re.u.slice(2, 4)] });
      tries = 0; helpBtn.textContent = 'Hint';
      board.setMoveColor(me);
    } });
  }

  /* ---------------------------------------------------------------- the end */
  function end() {
    progress(1); mood();
    fx.play('session', { delay: 200 }); fx.hold(sleep(1300));     // the streak waits for its turn
    finish(node, right, asked);
    const after = nodes[i + 1], s = streakInfo(), all = asked && right === asked;
    const face = !asked || right * 2 >= asked ? 'happy' : 'calm';
    session?.destroy(); session = null;
    page.classList.add('over');
    const big = talkingKnight({ size: 130 });
    body.replaceChildren(h('div', { class: 'ls-end' }, big.el,
      h('div', { class: 'ls-facts' }, asked ? h('div', null, h('b', null, `${right} of ${asked}`), h('span', null, 'right at the first try')) : null,
        h('div', null, h('b', null, flame(s.today), s.now), h('span', null, streakLine(s)))),
      h('div', { class: 'ls-go' },
        h('a', { class: 'btn big', href: '#/book' }, after ? 'Continue on the trail' : 'Back to the trail'),
        node.kind === 'lesson' ? h('a', { class: 'btn sec', href: readHref }, 'Read the chapter') : null,
        node.kind === 'lesson' ? videoButton(node.id, node.title) : null,
        h('button', { type: 'button', class: 'btn ghost', onclick: () => window.dispatchEvent(new Event('hashchange')) }, 'Do it again'))));
    primary = body.querySelector('.btn.big');
    big.say({ title: node.kind === 'lesson' ? 'Lesson done' : 'Done', face,
      text: (all ? 'Not one mistake. ' : '') + (node.kind === 'lesson' ? 'Want the full story? The chapter explains everything we did, with its sources.' : after ? `Next on the trail: ${after.title}.` : 'That was the last one.') });
    big.k.el.classList.add('hop');
  }

  /* ---------------------------------------------------------------- start */
  function begin() {
    if (node.kind === 'play') {
      const p = node.stop.play;
      body.classList.add('play');
      knight.say({ text: 'Now play it out for real. The other side defends as well as it can, and you can ask for help below the board.', face: 'happy' });
      stage.replaceChildren();
      session = new PlaySession(stage, p, { onDone: res => { if (dead) return; finish(node, 1, 1); knight.say({ title: 'Done!', text: res.clean ? 'And without any help.' : 'Try it once more without help when you like.', face: 'happy' }); actions(h('a', { class: 'btn', href: '#/book' }, 'Continue on the trail')); progress(1); } });
      return;
    }
    board = new Board(stage, { fen: steps[0].fen, orientation: steps[0].side });
    next();
  }
  // asked once: a coach who talks is better heard, but nobody likes a phone that starts speaking by itself
  if (canSpeak && store.get('review.voice', null) === null) {
    if (steps) board = new Board(stage, { fen: steps[0].fen, orientation: steps[0].side });
    knight.say({ title: 'Shall I talk out loud?', text: 'I can read everything to you while we play. You can change it at any time at the top.', face: 'happy' });
    const go = v => () => { store.set('review.voice', v); drawVoice(); stage.replaceChildren(); begin(); };
    actions(button('Yes, talk to me', go(true)), button('No, I will read', go(false), 'sec'));
  } else begin();

  const onKey = e => {
    if (e.key !== 'Enter' && e.key !== 'ArrowRight') return;
    if (document.querySelector('.modal-bg') || /^(BUTTON|A|INPUT)$/.test(document.activeElement?.tagName) && e.key === 'Enter') return;
    primary?.click();
  };
  document.addEventListener('keydown', onKey);
  return () => { dead = true; run++; knight.hush(); sheet?.close(); session?.destroy(); document.removeEventListener('keydown', onKey); };
}
