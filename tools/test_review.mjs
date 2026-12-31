// Quick checks of the game review's rules, no engine needed: node tools/test_review.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Chess } from '../vendor/chess.js';
import { see, sacrifices, classify, posKey, openingBook, accuracy, evalText, derive, readPgn, terminal } from '../js/review/core.js';
import { facts, comment, sayable } from '../js/review/coach.js';

const move = (fen, san) => new Chess(fen).move(san);
const ev = (cp, pv = [], more = {}) => ({ cp, mate: null, pv, ...more });

// exchanges
assert.equal(see(new Chess('4k3/8/8/3n4/8/8/8/3RK3 w - - 0 1'), 'd5'), 3, 'free knight');
assert.equal(see(new Chess('4k3/8/4p3/3n4/8/8/8/3RK3 w - - 0 1'), 'd5'), -2, 'guarded knight costs the rook');
// sacrifices: a queen put en prise counts, a plain trade does not
assert.ok(sacrifices(move('6k1/5ppp/8/8/8/8/5PPP/3QR1K1 w - - 0 1', 'Qd8+')) === false, 'nothing can take: no sacrifice');
assert.ok(sacrifices(move('3r2k1/5ppp/8/8/8/8/5PPP/3QR1K1 w - - 0 1', 'Re8+')), 'rook offered on e8');
assert.ok(!sacrifices(move('3q2k1/2p2ppp/8/8/8/8/5PPP/3QR1K1 w - - 0 1', 'Qxd8+')), 'a mate is no sacrifice');
// labels
const start = new Chess().fen(), e4 = move(start, 'e4');
assert.equal(classify({ m: e4, b: ev(30, ['e2e4']), a: ev(-30), inBook: true }).kind, 'book');
assert.equal(classify({ m: e4, b: ev(30, ['e2e4']), a: ev(-30) }).kind, 'best');
assert.equal(classify({ m: e4, b: ev(30, ['d2d4']), a: ev(400) }).kind, 'blunder');
assert.equal(classify({ m: e4, b: ev(300, ['d2d4']), a: ev(-20), prevLost: 25 }).kind, 'miss');
assert.equal(classify({ m: move('7k/8/8/8/8/8/6q1/7K w - - 0 1', 'Kxg2'), b: ev(0, ['h1g2']), a: ev(0) }).kind, 'forced');
// evaluations and accuracy
assert.equal(evalText({ cp: -130, mate: null }, 'b'), '+1.3');
assert.equal(evalText({ cp: null, mate: 2 }, 'b'), '−M2');
assert.equal(terminal('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1').cp, 0, 'stalemate');
const perfect = Array.from({ length: 20 }, (_, i) => ({ m: { color: i % 2 ? 'b' : 'w' }, lost: 0 }));
assert.ok(accuracy(perfect, Array(21).fill(50), 'w') > 99.9);
// opening names
const book = openingBook(JSON.parse(readFileSync(new URL('../data/eco.json', import.meta.url))));
const it = new Chess(); it.loadPgn('1. e4 e5 2. Nf3 Nc6 3. Bc4');
assert.match(book.name(it.fen()), /Italian Game/);
assert.ok(!book.book('4k3/8/8/8/8/8/8/4K3 w - - 0 1') && posKey(start) === posKey(start.replace('0 1', '5 9')));
// a whole short game, with a checkmate and texts for every reader
const G = readPgn('1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7#');
const evs = [ev(30, ['e2e4']), ev(-30, ['e7e5']), ev(20, ['g1f3']), ev(0, ['g8f6']), ev(0, ['g1f3']), ev(20, ['g7g6']), { cp: null, mate: 1, pv: ['h5f7'] }, { cp: null, mate: 0, pv: [] }];
const r = derive(G, evs, book);
assert.equal(r.plies[5].kind, 'blunder'); assert.equal(r.plies[6].kind, 'best');
assert.match(comment(r.plies[5], { me: 'b' }).text, /Now <b>Qxf7#<\/b> is checkmate/);
for (const me of ['w', 'b', null]) for (const p of r.plies) { const c = comment(p, { me }); assert.ok(c.text && !/undefined|null|NaN/.test(c.title + c.text), c.text); }
assert.deepEqual(facts(r.plies[6].m), ['It is checkmate.']);
assert.equal(sayable('<b>Nxe5+</b> wins'), 'knight takes e5 check wins');
console.log('review rules: all checks passed');
