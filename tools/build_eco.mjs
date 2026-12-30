// Opening names for the game review: node tools/build_eco.mjs path/to/lichess-org/chess-openings  ->  data/eco.json
// Source: https://github.com/lichess-org/chess-openings (CC0). Every position on the way to a named opening counts as "book".
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess } from '../vendor/chess.js';
import { posKey } from '../js/review/core.js';

const dir = process.argv[2];
if (!dir) { console.error('usage: node tools/build_eco.mjs path/to/chess-openings'); process.exit(1); }
const names = [], pos = {};
for (const f of 'abcde') {
  for (const row of readFileSync(`${dir}/${f}.tsv`, 'utf8').trim().split('\n').slice(1)) {
    const [eco, name, pgn] = row.split('\t');
    const c = new Chess();
    c.loadPgn(pgn);
    for (const m of c.history({ verbose: true })) pos[posKey(m.after)] ??= -1;
    pos[posKey(c.fen())] = names.push(`${eco} ${name}`) - 1;
  }
}
const book = Object.keys(pos).filter(k => pos[k] < 0);
const named = Object.fromEntries(Object.entries(pos).filter(([, v]) => v >= 0));
writeFileSync(new URL('../data/eco.json', import.meta.url), JSON.stringify({ names, named, book: book.join(' ') }));
console.log(`${names.length} openings, ${Object.keys(pos).length} book positions`);
