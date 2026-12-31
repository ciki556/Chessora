// Checks of Lichess games, missed puzzles, merging them between devices, and the Guess the Move data: node tools/test_training.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const box = {};
globalThis.localStorage = { getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = String(v); }, removeItem: k => { delete box[k]; } };
globalThis.window = Object.assign(new EventTarget(), { matchMedia: () => ({ matches: false }) });
globalThis.CustomEvent ||= class extends Event {};
const { store, dayKey } = await import('../js/store.js');
const { Chess } = await import('../vendor/chess.js');
const { toGame, recentGames, ratingHistory } = await import('../js/lichess.js');
const { gameStats } = await import('../js/chesscom.js');
const { accounts, playerKey } = await import('../js/accounts.js');
const redo = await import('../js/redo.js');
const { merge } = await import('../js/merge.js');
const json = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url)));

// ---- Lichess games
const line = 'e4 e5 Qh5 Nc6 Bc4 Nf6 Qxf7#';
const raw = (o = {}) => ({ id: 'abcdEFGH', rated: true, variant: 'standard', speed: 'classical', createdAt: 1.79e12, lastMoveAt: 1.79e12 + 6e5, status: 'mate', winner: 'white', moves: line,
  players: { white: { user: { name: 'Ann' }, rating: 1500 }, black: { aiLevel: 3 } }, clock: { initial: 1800, increment: 20 },
  pgn: '[Event "x"]\n[White "Ann"]\n[Black "?"]\n[Result "1-0"]\n\n1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0\n', ...o });
const g = toGame(raw());
assert.equal(g.white.result, 'win'); assert.equal(g.black.result, 'checkmated'); assert.equal(g.black.username, 'Stockfish level 3');
assert.equal(g.time_control, '1800+20'); assert.equal(g.url, 'https://lichess.org/abcdEFGH');
assert.equal(toGame(raw({ moves: '' })), null, 'a game without moves is left out');
assert.equal(toGame(raw({ winner: undefined, status: 'draw' })).white.result, 'draw');
assert.equal(toGame(raw({ variant: 'chess960' })).rules, 'chess960');
assert.equal(toGame(raw({ speed: 'correspondence', clock: undefined, daysPerTurn: 2 })).time_control, '1/172800');

const lines = [raw({ id: 'aaaaaaaa' }), raw({ id: 'bbbbbbbb', variant: 'atomic' }), raw({ id: 'cccccccc', speed: 'blitz' }), raw({ id: 'dddddddd', speed: 'rapid' })].map(x => JSON.stringify(x)).join('\n') + '\n';
globalThis.fetch = async url => (url.includes('rating-history') ? new Response(JSON.stringify([{ name: 'rapid', points: [[new Date().getFullYear(), new Date().getMonth(), 1, 1510]] }, { name: 'Puzzles', points: [] }]))
  : new Response(new ReadableStream({ start(c) { const b = new TextEncoder().encode(lines); for (let i = 0; i < b.length; i += 97) c.enqueue(b.slice(i, i + 97)); c.close(); } })));
assert.deepEqual((await recentGames('ann', { max: 2 })).map(x => x.url.slice(-1)), ['a', 'c'], 'newest first, standard chess only, stops at max');
assert.equal((await ratingHistory('ann')).Rapid.length, 1);

store.set('linked', { chesscom: 'Ann', lichess: 'ann2' });
assert.deepEqual(accounts().map(a => a.key), ['ann', 'lichess:ann2']); assert.equal(playerKey(), 'ann+lichess:ann2');
const st = await gameStats([{ site: 'lichess', name: 'Lichess', user: 'ann', key: 'lichess:ann' }]);
assert.equal(st.counts.rapid, 2, 'classical counts as rapid'); assert.equal(st.counts.w, 2);

// ---- missed puzzles: 1, 3, 7 days, then done; a miss starts again
const on = n => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() + n); return dayKey(d); };
redo.miss('p', 'fork');
assert.equal(store.get('pz.redo.p').due, on(1)); assert.equal(redo.due().length, 0);
assert.equal(redo.answer('p', true), 3); assert.equal(redo.answer('p', true), 7);
assert.equal(redo.answer('p', false), 1); assert.equal(store.get('pz.redo.p').s, 0);
redo.answer('p', true); redo.answer('p', true);
assert.equal(redo.answer('p', true), 0); assert.equal(redo.waiting(), 0);
const both = merge({ pz: { redo: { p: { c: 'x', s: 0, due: '1' } } } }, { pz: { redo: { p: { c: 'x', s: 1, due: '3' } } } }, { pz: { redo: { p: { c: 'x', s: 0, due: '2' } } } }, 'remote');
assert.deepEqual(both.pz.redo.p, { c: 'x', s: 0, due: '2' }, 'step and date stay together');

// ---- Guess the Move: every game can be replayed, every alternative is legal, notes are clean
const { games } = json('masters.json');
for (const m of games) {
  const c = new Chess();
  m.moves.forEach(([san, , text], i) => {
    const mine = i >= m.start && c.turn() === m.you, legal = new Set(c.moves({ verbose: true }).map(x => x.from + x.to + (x.promotion || '')));
    for (const u in m.alt[i] || {}) assert.ok(mine && legal.has(u), `${m.id} ${i} ${u}`);
    if (m.key.includes(i)) assert.ok(mine, `${m.id}: key moment ${i} is the reader's move`);
    assert.equal(c.move(san).san, san);
    if (text) assert.ok(!/[{}[\]<>|]|''/.test(text.replace(/\[\d*\.?[^\]]*\]/g, '')), `${m.id}: markup left in "${text.slice(0, 60)}"`);
  });
}
// ---- puzzles: no doubles inside a theme, the solution can be played
for (const [cat, l] of Object.entries(json('puzzles.json').puzzles)) {
  assert.equal(new Set(l.map(p => p[0])).size, l.length, cat);
  for (const p of l.filter(p => p[3] > 1900)) { const c = new Chess(p[1]); for (const u of p[2].split(' ')) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); }
}
console.log(`training: all checks passed (${games.length} games)`);
