// Opening trainer in two steps. Learn: an arrow shows every move, the knight says why, you play it.
// Practise: the same line again from memory; the knight helps when you are stuck.
import { Chess } from '../../vendor/chess.js';
import { h, sleep, uciToMove, moveToUci, pick } from '../util.js';
import { touchToday } from '../store.js';
import * as fx from '../fx.js';
import { Board } from '../board.js';
import { getEngine, lineScore } from '../engine.js';
import { talkingKnight } from '../talker.js';
import { canSpeak, voiceOn, openVoice } from '../voice.js';
import { loadOpenings, drillSides, sideLines, learned, openingLearnt, reviewQueue, shortName, sideName, recordRun } from '../openings.js';
import { IDEAS, why } from '../openingtalk.js';

const NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const RIGHT = ['Right!', 'Exactly.', 'Well done.', 'That’s it.', 'Good.'];

/** "Knight to f6", "Bishop takes f7": a chess.js move in words. */
function words(m) {
  const w = m.flags.includes('k') ? 'castle kingside' : m.flags.includes('q') ? 'castle queenside'
    : `${NAMES[m.piece]} ${m.captured ? 'takes' : 'to'} ${m.to}`;
  return w[0].toUpperCase() + w.slice(1);
}
const arrow = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), color: 'green' });

export async function render(main, args) {
  const data = await loadOpenings();
  const queue = args[0] === 'review' ? reviewQueue(data).slice(0, 10) : [];
  if (args[0] === 'review' && !queue.length) { location.replace('#/openings'); return null; }
  let line, side, op, stage, chess, i, mistakes, tries, run = 0, dead = false, sheet = null, primary = null;
  const alive = r => !dead && r === run;

  /* ---------------------------------------------------------------- the page */
  const knight = talkingKnight({ size: 92 });
  const voice = h('button', { type: 'button', class: 'ls-voice', onclick: () => { knight.hush(); sheet = openVoice(drawVoice); } });
  const drawVoice = () => { voice.textContent = voiceOn() ? 'Voice on' : 'Voice off'; voice.setAttribute('aria-label', voice.textContent + '. Choose a voice'); };
  drawVoice(); voice.hidden = !canSpeak;
  const tab = (id, n, text) => h('button', { type: 'button', class: 'ot-tab', onclick: () => begin(id) }, h('i'), h('span', null, h('b', null, n), text));
  const tabs = { learn: tab('learn', 1, 'Learn'), practise: tab('practise', 2, 'Practise') };
  const title = h('h1', { class: 'ot-title' }), stageEl = h('div', { class: 'ls-board' }), foot = h('div', { class: 'ls-foot' });
  const page = h('div', { class: 'ls ot' },
    h('div', { class: 'ls-top' }, h('a', { class: 'ls-x', href: '#/openings', 'aria-label': 'Back to Openings' }, '✕'), h('div', { class: 'ot-tabs' }, tabs.learn, tabs.practise), voice),
    h('div', { class: 'ls-body' }, stageEl, h('div', { class: 'ls-side' }, title, knight.el, foot)));
  main.append(page);
  const board = new Board(stageEl, { orientation: 'white' });

  const button = (text, fn, cls = '') => h('button', { type: 'button', class: 'btn ' + cls, onclick: fn }, text);
  function actions(...b) { foot.replaceChildren(...b.filter(Boolean)); primary = foot.querySelector('.btn:not(.sec):not(.ghost)'); }
  const mood = m => { page.dataset.mood = m || ''; };
  const progress = () => { tabs[stage].querySelector('i').style.width = 100 * i / line.main.length + '%'; };

  /* ---------------------------------------------------------------- one run */
  function load(id, s, first) {
    line = data.lines[id]; op = data.openings[line.opening];
    side = drillSides(line).includes(s) ? s : drillSides(line)[0];
    title.replaceChildren(op.name, h('small', null, `${shortName(line)[0]} · you play ${sideName(side)}`));
    begin(first || (learned(line.id, side) ? 'practise' : 'learn'));
  }

  function begin(which) {
    run++; stage = which;
    chess = new Chess(); i = 0; mistakes = 0; tries = 0;
    for (const [id, t] of Object.entries(tabs)) { t.classList.toggle('on', id === stage); t.setAttribute('aria-pressed', id === stage); }
    tabs[stage].querySelector('i').style.width = '0%';
    if (stage === 'learn') tabs.practise.querySelector('i').style.width = '0%'; else tabs.learn.querySelector('i').style.width = '100%';
    mood(); board.setArrows([]); board.clearMarks();
    board.setOrientation(side === 'w' ? 'white' : 'black');
    board.setPosition(chess.fen(), { animate: false, lastMove: null });
    board.enableMoves(chess, { color: 'none', onMove });
    actions();
    if (stage === 'learn') {
      knight.say({ title: op.name, text: op.idea || IDEAS[op.id], face: 'happy' });
      actions(button('Show me the moves', () => { actions(); turn(run); }));
    } else turn(run);
  }

  /** Play the other side's move if it is its turn, then ask for ours. */
  async function turn(r) {
    let theirs = null;
    if (i < line.main.length && line.main[i].t !== side) {
      board.setMoveColor('none');
      await sleep(600); if (!alive(r)) return;
      theirs = line.main[i];
      const m = chess.move(uciToMove(theirs.uci));
      board.clearMarks(); board.setPosition(chess.fen(), { lastMove: [m.from, m.to] });
      i++; progress();
    }
    if (i >= line.main.length) { await sleep(500); if (alive(r)) finish(); return; }
    tries = 0; mood();
    const want = line.main[i], move = new Chess(chess.fen()).move(uciToMove(want.uci));
    const blunder = theirs && /^\?\??$/.test(theirs.mark), ev = theirs ? `${sideName(theirs.t)} played ${theirs.san}` : '', oops = blunder ? `${theirs.san} was a mistake. ` : '';
    if (stage === 'learn') {
      knight.say({ title: words(move), ev, text: oops + why(want, data, line.main[i - 1]), face: blunder ? 'wow' : 'calm' });
      board.setArrows([arrow(want.uci)]);
    } else {
      knight.say({ title: 'Your move', ev, text: oops + (i < 2 ? 'Play the line from memory.' : 'What comes next?'), face: 'think' });
      actions(button('Hint', help, 'sec'));
    }
    board.setMoveColor(side);
  }

  /** First name the piece, then show the arrow. */
  function help() {
    const want = line.main[i];
    if (!want || want.t !== side || chess.turn() !== side) return;
    mistakes++; tries++; mood();
    const move = new Chess(chess.fen()).move(uciToMove(want.uci));
    if (tries === 1) { knight.say({ title: 'A hint', text: `Move the ${NAMES[move.piece]}.`, face: 'think' }); actions(button('Show me', help, 'sec')); }
    else { board.setArrows([arrow(want.uci)]); knight.say({ title: words(move), text: why(want, data, line.main[i - 1]), face: 'calm' }); actions(); }
  }

  async function onMove(m) {
    const r = run, want = line.main[i];
    board.setMoveColor('none');
    if (moveToUci(m) !== want.uci) return wrong(m, want, r);
    board.setArrows([]); board.clearMarks(); mood('good'); fx.right(board, m.to, { note: i >> 1 });
    i++; progress();
    if (stage === 'practise') { actions(); knight.say({ title: pick(RIGHT), text: why(want, data, line.main[i - 2]), face: 'happy' }); }
    await sleep(stage === 'practise' ? 700 : 250);
    if (alive(r)) turn(r);
  }

  async function wrong(m, want, r) {
    const before = line.main[i - 1]?.fen || new Chess().fen();
    mood('bad'); fx.wrong(board, m.to);
    const mine = ++tries;
    if (stage === 'practise') mistakes++;
    const move = new Chess(before).move(uciToMove(want.uci)), show = stage === 'learn' || mine > 1;
    const next = stage === 'learn' ? 'Follow the green arrow.' : show ? `The move is <b>${words(move).toLowerCase()}</b>.` : `Try the ${NAMES[move.piece]}.`;
    knight.say({ title: 'Not our line', text: next, face: 'worried' });
    await sleep(650); if (!alive(r)) return;
    chess.undo(); board.clearMarks(); board.setPosition(chess.fen(), { lastMove: i ? [line.main[i - 1].uci.slice(0, 2), line.main[i - 1].uci.slice(2, 4)] : null });
    if (show) board.setArrows([arrow(want.uci)]);
    if (stage === 'practise') actions(show ? null : button('Show me', help, 'sec'));
    board.setMoveColor(side);
    if (stage === 'learn') return;
    // how bad was it? Said only when it really loses something and nothing has happened since
    const at = i, bad = await price(before, moveToUci(m), want.uci).catch(() => null);
    if (bad && alive(r) && i === at && tries === mine && chess.turn() === side) knight.say({ title: 'Not our line', text: `${bad} ${next}`, face: 'worried' });
  }

  async function price(fen, mine, right) {
    const score = async u => {
      const c = new Chess(fen); c.move(uciToMove(u));
      if (c.isGameOver()) return { v: c.isCheckmate() ? 100000 : 0 };
      const x = await getEngine().search(c.fen(), { depth: 11 });
      return { v: -lineScore(x.lines[0]), reply: x.best ? c.move(uciToMove(x.best)) : null };
    };
    const [a, b] = [await score(mine), await score(right)], loss = b.v - a.v;
    if (loss < 150) return '';
    return `${a.v < -50000 ? 'That gets you mated' : `That loses about ${Math.round(Math.min(loss, 900) / 100)} pawns’ worth`}${a.reply ? `: the answer is <b>${a.reply.san}</b>` : ''}.`;
  }

  /* ---------------------------------------------------------------- the end of a run */
  function finish() {
    board.disableMoves(); board.setArrows([]); mood();
    if (stage === 'learn') {
      recordRun(line.id, side, 'learn', 0);
      knight.say({ title: 'Now you', text: 'Same moves again, this time without arrows.', face: 'happy' });
      actions(button('Practise', () => begin('practise')), button('Show me again', () => begin('learn'), 'sec'));
      return;
    }
    const had = openingLearnt(op, data);
    recordRun(line.id, side, 'practise', mistakes);
    touchToday('opening');
    fx.play(mistakes ? 'solvedLate' : 'session', { delay: 200 });
    const go = nextUp(), nextBtn = cls => go && button(go.text, go.fn, cls);
    if (mistakes) {
      knight.say({ title: 'Nearly there', text: `You needed help ${mistakes === 1 ? 'once' : mistakes + ' times'}. Play it without help and the line is learnt.`, face: 'calm' });
      actions(button('Try again', () => begin('practise')), nextBtn('sec'));
      return;
    }
    mood('good'); knight.k.el.classList.add('hop'); setTimeout(() => knight.k.el.classList.remove('hop'), 1500);
    const whole = !had && openingLearnt(op, data), left = sideLines(op, data, side).filter(id => !learned(id, side)).length;
    knight.say({ title: whole ? 'Opening learnt!' : 'Line learnt!', face: 'happy',
      text: whole ? `You know every line here as ${sideName(side)}. I will bring them back so you do not forget.` : left ? `${left} more line${left === 1 ? '' : 's'} to go as ${sideName(side)}.` : 'Not one mistake.' });
    actions(nextBtn('') || h('a', { class: 'btn', href: '#/openings' }, 'Back to Openings'), button('Again', () => begin('practise'), 'sec'));
  }
  function nextUp() {
    if (queue.length) {
      const q = queue[queue.findIndex(x => x.id === line.id && x.s === side) + 1];
      return q ? { text: 'Next line', fn: () => load(q.id, q.s, 'practise') } : null;
    }
    const ids = sideLines(op, data, side), k = ids.indexOf(line.id), id = [...ids.slice(k + 1), ...ids.slice(0, k)].find(x => !learned(x, side));
    return id ? { text: 'Next line', fn: () => { location.hash = `#/train/${id}/${side}`; } } : null;
  }

  if (queue.length) load(queue[0].id, queue[0].s, 'practise');
  else load(data.lines[args[0]] ? args[0] : Object.keys(data.lines)[0], args[1]);

  const onKey = e => {
    if (e.key !== 'Enter' && e.key !== 'ArrowRight') return;
    if (document.querySelector('.modal-bg') || (/^(BUTTON|A|INPUT)$/.test(document.activeElement?.tagName) && e.key === 'Enter')) return;
    primary?.click();
  };
  document.addEventListener('keydown', onKey);
  return () => { dead = true; run++; knight.hush(); sheet?.close(); document.removeEventListener('keydown', onKey); };
}
