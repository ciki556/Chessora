// Writes js/puzzles.js: the mates in two on the site, with every legal move worked out in advance (chess.js, data/puzzles.json).
//   node website/tools/puzzles.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess } from '../../vendor/chess.js';
const at = p => new URL(p, import.meta.url);
const all = JSON.parse(readFileSync(at('../../data/puzzles.json'))).puzzles.mate2;
const IDS = process.argv.slice(2).length ? process.argv.slice(2) : ['7LQCx', 'KD6d8', 'N6ZC2'];
const uci = m => m.from + m.to;
const legal = c => { const o = {}; for (const m of c.moves({ verbose: true })) (o[m.from] ||= []).push(m.to); for (const k in o) o[k] = [...new Set(o[k])]; return o; };
const out = IDS.map(id => {
  const [, fen, moves, rating] = all.find(p => p[0] === id), m = moves.split(' '), c = new Chess(fen);
  const mv = u => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || 'q' });
  mv(m[0]);
  const start = c.fen().split(' ')[0], side = c.turn(), one = legal(c);
  const san1 = mv(m[1]).san, after1 = c.fen().split(' ')[0]; const r = mv(m[2]), after2 = c.fen().split(' ')[0], two = legal(c);
  const ends = {};
  for (const x of c.moves({ verbose: true })) { const d = new Chess(c.fen()); d.move(x); if (d.isCheckmate()) ends[uci(x)] = [d.fen().split(' ')[0], x.san]; }
  return { id, rating, side, last: m[0].slice(0, 4), steps: [{ fen: start, legal: one, right: { [m[1].slice(0, 4)]: [after1, san1] }, reply: [after2, r.san, uci(r)] }, { fen: after2, legal: two, right: ends }] };
});
writeFileSync(at('../js/puzzles.js'), '// Made by tools/puzzles.mjs from the Lichess puzzle database (CC0).\nexport const PUZZLES = ' + JSON.stringify(out) + ';\n');
