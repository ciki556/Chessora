// content/lessons.mjs + data/book.json -> data/lessons.json. Every move is played on a real board; a mistake stops the build.
//   node tools/build_lessons.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess } from '../vendor/chess.js';
import { LESSONS, STOPS } from '../content/lessons.mjs';

const root = new URL('../', import.meta.url);
const book = JSON.parse(readFileSync(new URL('data/book.json', root)));
const cats = JSON.parse(readFileSync(new URL('data/puzzles.json', root))).puzzles;
const chapters = book.parts.flatMap(p => p.chapters);
const errors = [], out = {};
const uci = m => m.from + m.to + (m.promotion || '');
const COLORS = { g: 'green', r: 'red', o: 'orange', b: 'blue', y: 'yellow' };
const open = fen => { const c = new Chess(); c.load(fen, { skipValidation: true }); return c; };
const FACES = ['calm', 'happy', 'wow', 'worried', 'think'];

function build(ch, steps) {
  const fig = n => { const b = ch.blocks.find(b => b.fig === n); if (!b) throw new Error(`no diagram ${n}`); return b; };
  const mainline = b => b.line?.map(m => m.u) || (b.moves ? b.moves : null);
  // -> { fen, block, from }
  const position = at => {
    if (typeof at === 'number') return { fen: fig(at).fen, block: fig(at), from: 0 };
    if (Array.isArray(at)) {
      const b = fig(at[0]), c = open(b.fen);
      for (const u of mainline(b).slice(0, at[1])) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      return { fen: c.fen(), block: b, from: at[1] };
    }
    if (at.startsWith('moves ')) { const c = new Chess(); at.slice(6).split(' ').forEach(s => c.move(s)); return { fen: c.fen(), from: 0 }; }
    return { fen: at, from: 0 };
  };
  const res = [];
  let side = 'white', fen = null;
  steps.forEach((s, i) => {
    try {
      const p = s.at != null ? position(s.at) : null, o = { k: s.k, t: s.t };
      if (p) fen = p.fen;
      if (!fen) throw new Error('the first step needs a position');
      const c = s.k === 'say' || s.k === 'quiz' || s.k === 'tap' ? null : open(fen);
      o.fen = fen;
      const now = s.side || (p ? (s.k === 'move' && !s.line ? null : p.block?.orient) : null) || (p ? 'white' : side);
      if (s.face) { if (!FACES.includes(s.face)) throw new Error('face ' + s.face); o.face = s.face; }
      const whole = typeof s.at === 'number';   // a diagram shown as it is brings its own arrows and colours
      const talk = s.k === 'say' || s.k === 'quiz';
      const arrows = s.arrows ? s.arrows.map(a => ({ from: a.slice(2, 4), to: a.slice(4, 6), color: COLORS[a[0]] })) : whole && talk && !s.marks ? p.block.arrows : null;
      if (arrows?.length) o.arrows = arrows;
      const marks = s.marks || (whole && talk && !s.arrows ? p.block.marks : null);
      if (marks && Object.keys(marks).length) o.marks = marks;
      if (s.k === 'demo' || s.k === 'move') {
        let lead = null, list;
        if (s.moves) list = s.moves.split(' ');
        else {
          const b = p.block; if (!b) throw new Error('no moves');
          list = mainline(b).slice(p.from).map(u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }));
          if (s.upto) list = list.slice(0, s.upto - p.from);
          if (b.t === 'solve' && b.lead && p.from === 0) lead = list.shift();
        }
        if (s.lead) lead = s.lead;
        if (lead) o.lead = uci(c.move(lead));
        const start = c.fen(), turn = c.turn();
        const mv = list.map(m => { const r = c.move(m); return { u: uci(r), s: r.san, f: c.fen() }; });
        if (s.k === 'demo') {
          const base = s.from || 0, seen = new Set();
          mv.forEach((m, j) => { if (s.c[j + base]) { m.c = s.c[j + base]; seen.add(String(j + base)); } });
          for (const key of Object.keys(s.c)) if (!seen.has(key)) throw new Error('comment on half-move ' + key + ' is not reached');
          fen = c.fen(); o.mv = mv;
        } else {
          const me = s.side && s.line ? s.side[0] : turn;
          if (s.line && turn !== me) { const first = mv.shift(); o.lead = first.u; }
          else if (s.line) o.line = 1;
          if (s.line) o.line = 1;
          // it must end on the pupil's move
          if (mv.length % 2 === 0) { if (!s.line) throw new Error('ends on a reply'); mv.pop(); }
          o.mv = mv;
          if (s.alt) o.alt = s.alt.split(' ').map(a => uci(open(start).move(a)));
          fen = mv.at(-1).f;
          if (!s.side && !(p?.block?.orient && s.at === 15)) side = me === 'w' ? 'white' : 'black';
        }
      }
      o.side = s.k === 'move' && !s.side ? (open(o.mv.length ? o.fen : fen).turn() === (o.lead ? 'b' : 'w') ? 'white' : 'black') : now;
      side = o.side;
      if (s.k === 'tap') {
        const m = /^reach (..)$/.exec(s.sq);
        o.sq = m ? [...new Set(new Chess(fen).moves({ square: m[1], verbose: true }).map(x => x.to))] : s.sq.split(' ');
        if (!o.sq.length || o.sq.some(q => !/^[a-h][1-8]$/.test(q))) throw new Error('squares');
      }
      if (s.k === 'quiz') { if (s.a.length < 2 || new Set(s.a).size !== s.a.length) throw new Error('answers'); o.a = s.a; }
      if (s.k !== 'say' && s.k !== 'demo') { if (!s.ok) throw new Error('no answer text'); o.ok = s.ok; }
      if (s.k === 'move' || s.k === 'tap') { if (!s.hint) throw new Error('no hint'); o.hint = s.hint; }
      res.push(o);
    } catch (e) { errors.push(`${ch.id}, step ${i + 1}: ${e.message}`); }
  });
  return res;
}

for (const ch of chapters) {
  if (!LESSONS[ch.id]) { errors.push(ch.id + ': no lesson'); continue; }
  out[ch.id] = build(ch, LESSONS[ch.id]);
}
for (const id of [...Object.keys(LESSONS), ...Object.keys(STOPS)]) if (!chapters.some(c => c.id === id)) errors.push(id + ': no such chapter');
for (const [id, s] of Object.entries(STOPS)) {
  if (s.k === 'puzzles' && !cats[s.cat]) errors.push(`${id}: no puzzles "${s.cat}"`);
  if (s.k === 'play') {
    const b = chapters.find(c => c.id === id)?.blocks.find(b => b.id === s.block && b.t === 'play');
    if (!b) errors.push(`${id}: no exercise ${s.block}`); else s.play = { fen: b.fen, gen: b.gen, side: b.side, goal: b.goal, task: b.task, hint: b.hint, hold: b.hold };
  }
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
writeFileSync(new URL('data/lessons.json', root), JSON.stringify({ lessons: out, stops: STOPS }));
const all = Object.values(out).flat();
console.log(`${Object.keys(out).length} lessons, ${all.length} steps (${all.filter(s => s.k !== 'say' && s.k !== 'demo').length} for the pupil), ${Object.keys(STOPS).length} stops`);
