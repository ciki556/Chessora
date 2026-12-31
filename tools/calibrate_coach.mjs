// Plays the coach's ratings (js/coachbot.js) against each other and prints the rating gap that the results show.
//   node tools/calibrate_coach.mjs 1200-1350 [seconds]      (one pair per run; start several runs side by side)
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Chess } from '../vendor/chess.js';
import { Engine } from '../js/engine.js';
import { coachMove } from '../js/coachbot.js';

const SF = fileURLToPath(new URL('../vendor/stockfish/stockfish-19-lite-single.js', import.meta.url));
// js/engine.js expects a browser worker: give it one that talks to a node process
globalThis.Worker = class {
  constructor() {
    this.p = spawn(process.execPath, [SF]); let rest = '';
    this.p.stdout.on('data', d => { const l = (rest + d).split(/\r?\n/); rest = l.pop(); for (const x of l) this.onmessage?.({ data: x }); });
  }
  postMessage(s) { this.p.stdin.write(s + '\n'); }
  terminate() { this.p.kill(); }
};
const [a, b] = (process.argv[2] || '1200-1350').split('-').map(Number), end = Date.now() + (Number(process.argv[3]) || 50) * 1000;

/** 1, ½ or 0 for `a`. */
async function game(engine, a, b, aWhite) {
  const c = new Chess();
  for (let i = 0; i < 4; i++) { const l = c.moves(); c.move(l[Math.floor(Math.random() * l.length)]); }
  for (let n = 0; n < 240 && !c.isGameOver(); n++) { const u = await coachMove(engine, c.fen(), (c.turn() === 'w') === aWhite ? a : b); c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); }
  return c.isCheckmate() ? ((c.turn() === 'b') === aWhite ? 1 : 0) : 0.5;
}
const engine = new Engine();
let score = 0, n = 0;
while (Date.now() < end) { score += await game(engine, a, b, n % 2 === 0); n++; }
engine.quit();
const p = Math.max(0.5 / n, Math.min(1 - 0.5 / n, score / n));
console.log(`${a} v ${b}: ${score}/${n}, gap ${Math.round(-400 * Math.log10(1 / p - 1))} (wanted ${a - b})`);
process.exit();
