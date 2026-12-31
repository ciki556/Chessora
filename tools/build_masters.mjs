// data/masters.json: famous games for "Guess the move". Moves and notes come word for word from the Wikipedia articles stored
// in sources/wikipedia/games/ (CC BY-SA 4.0); Stockfish says which other moves would have been as good as the one played.
//   node tools/build_masters.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { Chess } from '../vendor/chess.js';
import { openingBook } from '../js/review/core.js';

const DIR = new URL('../sources/wikipedia/games/', import.meta.url), DEPTH = 16, WORKERS = 4;
// level 1: short and forcing, 2: longer combinations, 3: slower or harder to follow
const GAMES = [
  ['opera', 'Opera_Game', 'The Opera Game', 1, 'Paul Morphy', 'Duke of Brunswick and Count Isouard', 'Paris, 1858', 'Develop every piece, then attack. Often the first famous game people study.'],
  ['peruvian', 'Peruvian_Immortal', 'The Peruvian Immortal', 1, 'Esteban Canal', 'Amateur', 'Budapest, 1934', 'White gives up both rooks and the queen, and mates on move 14.'],
  ['immortal', 'Immortal_Game', 'The Immortal Game', 2, 'Adolf Anderssen', 'Lionel Kieseritzky', 'London, 1851', 'A King’s Gambit in which White wins with three minor pieces left.'],
  ['evergreen', 'Evergreen_Game', 'The Evergreen Game', 2, 'Adolf Anderssen', 'Jean Dufresne', 'Berlin, 1852', 'An Evans Gambit that ends in a double check.'],
  ['bauer', 'Lasker_versus_Bauer_Amsterdam_1889', 'Lasker – Bauer', 2, 'Emanuel Lasker', 'Johann Bauer', 'Amsterdam, 1889', 'The double bishop sacrifice that later players copied.'],
  ['gold', 'Levitsky_versus_Marshall', 'The Gold Coins Game', 2, 'Stepan Levitsky', 'Frank Marshall', 'Breslau, 1912', 'You are Black, and the last move is one of the most famous ever played.'],
  ['rubinstein', 'Rotlewi_versus_Rubinstein', 'Rubinstein’s Immortal Game', 2, 'Gersz Rotlewi', 'Akiba Rubinstein', 'Łódź, 1907', 'You are Black. Every piece joins the attack.'],
  ['polish', 'Polish_Immortal', 'The Polish Immortal', 1, 'Glucksberg', 'Miguel Najdorf', 'Warsaw', 'You are Black, and all four of your minor pieces are given up.'],
  ['uruguayan', 'Uruguayan_Immortal', 'The Uruguayan Immortal', 3, 'Molinari', 'Luis Roux Cabral', 'Montevideo, 1943', 'You are Black, with almost every piece hanging at the end.'],
  ['zugzwang', 'Immortal_Zugzwang_Game', 'The Immortal Zugzwang Game', 3, 'Friedrich Sämisch', 'Aron Nimzowitsch', 'Copenhagen, 1923', 'You are Black. White ends up with a full board and no good move.'],
  ['century', 'Game_of_the_Century_chess', 'The Game of the Century', 3, 'Donald Byrne', 'Bobby Fischer', 'New York, 1956', 'You are Black, as Fischer was at 13.'],
  ['avro', 'Botvinnik_versus_Capablanca_AVRO_1938', 'Botvinnik – Capablanca', 3, 'Mikhail Botvinnik', 'José Raúl Capablanca', 'AVRO, 1938', 'A long plan in the centre, finished by a sacrifice.'],
  ['kasparov', 'Kasparov_s_Immortal', 'Kasparov’s Immortal', 3, 'Garry Kasparov', 'Veselin Topalov', 'Wijk aan Zee, 1999', 'White chases the black king across the whole board.'],
  ['deepblue', 'Deep_Blue_versus_Kasparov_1996_Game_1', 'Deep Blue – Kasparov', 3, 'Deep Blue', 'Garry Kasparov', 'Philadelphia, 1996', 'The first classical game a computer won against a reigning world champion.'],
];

/* ------------------------------------------------------------------ wiki text -> moves and notes */
/** Remove {{…}} blocks whose name matches, nested braces included. */
function dropBlocks(s, name) {
  for (let i; (i = s.search(name)) >= 0;) {
    let d = 0, j = i;
    do { if (s.startsWith('{{', j)) { d++; j += 2; } else if (s.startsWith('}}', j)) { d--; j += 2; } else j++; } while (d && j < s.length);
    s = s.slice(0, i) + s.slice(j);
  }
  return s;
}
function plain(s) {
  s = s.replace(/<!--.*?-->/gs, '').replace(/<ref[^>]*\/>/g, '').replace(/<ref[^>]*>.*?<\/ref>/gs, '');
  s = dropBlocks(s, /\{\{\s*(chess diagram|sfn|harv|efn|cite|citation|clear|r\||cn\b|fact)/i);
  s = s.replace(/\{\{pb\}\}/g, ' ').replace(/\{\{(?:chesspunc|chessAN|em)\|([^{}]*)\}\}/gi, '$1').replace(/\{\{chessgloss\|(?:[^{}|]*\|)?([^{}|]*)\}\}/gi, '$1');
  s = s.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\[https?:\S+ ([^\]]*)\]/g, '$1').replace(/<\/?(?:br|blockquote|sup|sub|i|b|small)[^>]*>/g, ' ');
  return s.replace(/&nbsp;/g, ' ').replace(/&mdash;/g, '—').replace(/&ndash;/g, '–');
}
const tidy = s => s.replace(/''+/g, '').replace(/\s*\((?:see )?(?:the )?diagram[^)]*\)/gi, '').replace(/\s+/g, ' ').replace(/ ([,;:]|\.(?!\.))/g, '$1').replace(/^\s*:+\s*/, '').trim();
/** Whole sentences only, up to about `max` characters. */
function cut(s, max = 420) {
  if (/:$/.test(s)) s = s.slice(0, s.search(/[^.!?]*:$/)).trim();   // announced a list that is not taken over
  if (s.length <= max) return s;
  let end = 0;
  for (const m of s.matchAll(/[.!?]["”)]?(?= [A-Z"“])/g)) { const e = m.index + m[0].length; if (e > max) break; if (!/(?:\d|\b[A-Z]|vs|Dr|Mr|St|cf|e\.g|i\.e)\.$/.test(s.slice(0, e)) && (s.slice(0, e).match(/"/g) || []).length % 2 === 0) end = e; }
  return end > 40 ? s.slice(0, end) : '';
}

function parse(file) {
  const raw = readFileSync(new URL(file + '.wiki', DIR), 'utf8'), rev = raw.match(/^<!-- (.*?) \| revision (\d+)/);
  let text = plain(raw.slice(raw.indexOf('\n'))).replace(/\r/g, '');
  text = text.slice(text.search(/\n\s*White:/)).replace(/^;(\d.*)$/gm, "'''$1'''");
  const chess = new Chess(), notes = {};
  let on = false;
  for (const line of text.split('\n')) {
    if (/^==/.test(line) || (on && chess.isGameOver() && /^'''/.test(line))) break;
    const bold = [...line.matchAll(/'''(.*?)'''/g)].map(m => m[1]).join(' ');
    let score = 0;
    if (/^'''/.test(line) && bold) {
      for (const t of bold.replace(/e\.p\./g, '').split(/\s+/)) {
        const w = t.replace(/^\d+\.+/, '');
        if (/^(1[–-]0|0[–-]1|½[–-]½)$/.test(w)) { score = 1; break; }
        const san = w.replace(/^0-0-0/, 'O-O-O').replace(/^0-0/, 'O-O').replace(/[?!]+$/, '');
        if (!/^[NBRQKOa-h]/.test(san)) continue;
        const mv = chess.move(san), mark = w.match(/[?!]+$/)?.[0];
        if (mark) (notes[chess.history().length] ||= {}).mark = mark;
        on = true;
        void mv;
      }
      if (score) break;
      continue;
    }
    if (!on || !/^:[^*:]/.test(line)) continue;
    const t = tidy(line), n = chess.history().length;
    if (t) { const o = (notes[n] ||= {}); o.t = o.t ? o.t + ' ' + t : t; }
  }
  // the note after the last move stands behind the result
  const tail = text.slice(text.lastIndexOf('\n', text.search(/(1[–-]0|0[–-]1)'''/)) + 1).split('\n')[1];
  if (tail && /^:[^*:]/.test(tail)) (notes[chess.history().length] ||= {}).t ||= tidy(tail);
  for (const k in notes) if (notes[k].t) { notes[k].t = cut(notes[k].t); if (!notes[k].t) delete notes[k].t; }
  if (!chess.history().length) throw new Error('no moves found in ' + file + ': ' + text.slice(0, 200));
  return { title: rev[1], rev: rev[2], moves: chess.history({ verbose: true }), notes };
}

/* ------------------------------------------------------------------ Stockfish */
class Engine {
  constructor() {
    this.p = spawn('node', [new URL('../vendor/stockfish/stockfish-19-lite-single.js', import.meta.url).pathname]);
    let buf = '';
    this.p.stdout.on('data', d => { buf += d; const l = buf.split('\n'); buf = l.pop(); l.forEach(x => this.on?.(x)); });
    this.send('uci'); this.send('setoption name MultiPV value 8');
  }
  send(c) { this.p.stdin.write(c + '\n'); }
  search(fen, only) {
    return new Promise(res => {
      const lines = [];
      this.on = x => {
        const m = x.match(/ multipv (\d+) .*?score (cp|mate) (-?\d+).* pv (\S+)/);
        if (m) lines[m[1] - 1] = { u: m[4], w: m[2] === 'mate' ? (m[3] > 0 ? 100 : 0) : 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * m[3])) - 1) };
        else if (x.startsWith('bestmove')) res(lines);
      };
      this.send('position fen ' + fen); this.send(`go depth ${DEPTH}${only ? ' searchmoves ' + only : ''}`);
    });
  }
}

const book = openingBook(JSON.parse(readFileSync(new URL('../data/eco.json', import.meta.url))));
const jobs = [], out = GAMES.map(([id, file, name, level, white, black, where, blurb]) => {
  const g = parse(file), n = g.moves.length, you = g.moves[n - 1].color;   // in all of these the winner makes the last move
  let start = 0;
  g.moves.forEach((m, i) => { if (book.book(m.after)) start = i + 1; });
  if (n < 25) throw new Error(`${id}: only ${n} moves, last ${g.moves[n - 1].san}`);
  start = Math.min(Math.max(start, 6), n - 12);
  if (g.moves[start].color !== you) start++;
  const rec = { id, name, level, white, black, where, blurb, you, start, opening: g.moves.slice(0, start).map(m => book.name(m.after)).filter(Boolean).at(-1) || '',
    moves: g.moves.map((m, i) => { const x = g.notes[i + 1]; return [m.san, ...(x ? [x.mark || '', ...(x.t ? [x.t] : [])] : [])]; }), alt: {}, key: [],
    src: { title: g.title, url: `https://en.wikipedia.org/w/index.php?oldid=${g.rev}` } };
  for (let i = start; i < n; i += 2) jobs.push({ rec, i, m: g.moves[i], prev: g.moves[i - 1] });
  return rec;
});
if (process.argv.includes('--parse')) { for (const r of out) console.log(r.id, r.you, r.start, r.moves.length, r.moves.filter(m => m[2]).length, r.opening, '|', r.moves.at(-1)); process.exit(); }

await Promise.all(Array.from({ length: WORKERS }, async () => {
  const eng = new Engine();
  for (let j; (j = jobs.shift());) {
    const { rec, i, m, prev } = j, uci = m.from + m.to + (m.promotion || '');
    const lines = await eng.search(m.before);
    const was = lines.find(l => l.u === uci) || (await eng.search(m.before, uci))[0];
    // 1: as good as the move played, 2: clearly better
    const alt = lines.filter(l => l.u !== uci && l.w >= was.w - 3).map(l => [l.u, l.w >= was.w + 8 ? 2 : 1]);
    if (alt.length) rec.alt[i] = Object.fromEntries(alt);
    const back = prev?.captured && prev.to === m.to;
    if (/!/.test(rec.moves[i][1] || '') || (!alt.length && !back && lines.length > 3)) rec.key.push(i);
  }
  eng.p.kill();
}));
for (const r of out) { r.key.sort((a, b) => a - b); console.log(`${r.id}: ${r.moves.length} plies, guess from ${r.start}, ${r.key.length} key moments`); }
writeFileSync(new URL('../data/masters.json', import.meta.url), JSON.stringify({ source: 'Wikipedia, CC BY-SA 4.0', games: out }));
process.exit();
