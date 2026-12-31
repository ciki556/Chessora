// Quick checks of "Find the move that lost you the game", no engine or network needed: node website/tools/test_lost.mjs
import assert from 'node:assert/strict';
import { cleanName, isLoss, decisive, sideOf, losses } from '../js/lostmove.js';
import { toGame } from '../../js/lichess.js';

assert.equal(cleanName('chesscom', ' https://www.chess.com/member/Some_One?x=1 '), 'Some_One');
assert.equal(cleanName('lichess', 'lichess.org/@/abc/all'), 'abc');
assert.equal(cleanName('lichess', '@abc'), 'abc');
for (const bad of ['', 'a b', '<b>', 'é']) assert.equal(cleanName('chesscom', bad), null);

const long = '[Event "1. test"]\n\n1. e4 { [%clk 0:10:00] } 1... e5 2. Nf3 Nc6 3. Bc4 Nf6 4. d3 Be7 5. O-O O-O 6. c3 d6 7. h3 0-1';
const raw = { id: 'abcd1234', variant: 'standard', speed: 'rapid', status: 'resign', winner: 'black', createdAt: 1e12, lastMoveAt: 1.0000006e12, pgn: long, moves: 'e4 e5',
  clock: { initial: 600, increment: 5 }, players: { white: { user: { name: 'Me' }, rating: 1200 }, black: { aiLevel: 3 } } };
const g = toGame(raw);
assert.deepEqual([g.url, g.time_control, g.end_time, g.white.result, g.black.result, g.black.username, g.black.rating], ['https://lichess.org/abcd1234', '600+5', 1000000600, 'resigned', 'win', 'Stockfish level 3', null]);
assert.equal(sideOf(g, 'ME'), 'w');
assert.ok(isLoss(g, 'me'));
assert.ok(!isLoss(toGame({ ...raw, winner: 'white' }), 'me'), 'a win');
assert.ok(!isLoss(toGame({ ...raw, winner: undefined }), 'me'), 'a draw');
assert.ok(!isLoss(toGame({ ...raw, speed: 'bullet' }), 'me'), 'bullet');
assert.ok(!isLoss(toGame({ ...raw, pgn: '1. e4 e5 2. Nf3 0-1' }), 'me'), 'abandoned');

const m = (id, winBefore, winAfter) => ({ id, winBefore, winAfter });
assert.equal(decisive([]), null);
assert.equal(decisive([m('early', 60, 5), m('late', 80, 20), m('lost already', 30, 5)]).id, 'late', 'the last real chance');
assert.equal(decisive([m('a', 95, 60), m('b', 95, 50)]).id, 'b', 'otherwise the most expensive one');

globalThis.fetch = async () => new Response([raw, { ...raw, id: 'chess960', variant: 'chess960' }, { ...raw, id: 'second00' }].map(x => JSON.stringify(x)).join('\n') + '\n');
assert.deepEqual((await losses('lichess', 'me')).map(x => x.url.slice(-8)), ['abcd1234', 'second00']);
globalThis.fetch = async () => new Response('', { status: 404 });
await assert.rejects(losses('lichess', 'nobody'), /no player/);
globalThis.fetch = async () => { throw new TypeError('Failed to fetch'); };
await assert.rejects(losses('chesscom', 'someone'), /Could not read the games from chess.com/);
globalThis.fetch = async () => new Response('<!DOCTYPE html>');
await assert.rejects(losses('chesscom', 'someone'), /Could not read the games from chess.com/);
console.log('lost move: all good');
