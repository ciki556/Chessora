// The boxes "In your games": the reader's own numbers next to the text they belong to. Not used at the moment:
// they are hidden in the book (case 'me' in js/views/book.js), the openings list and sparring until they return as a paid feature.
import { h } from './util.js';
import { live, linkPrompt } from './me.js';
import { myPuzzles } from './finder.js';
import { MEET } from './patterns.js';

const pl = (n, w, many = w + 's') => `${n} ${n === 1 ? w : many}`;
const wl = r => `${r.w} won, ${r.l} lost` + (r.n - r.w - r.l ? `, ${r.n - r.w - r.l} drawn` : '');
/** SAN at ply k (0-based) as it is written in the book: 2.exd5, 2...d6 */
const num = (k, san) => `${(k >> 1) + 1}${k % 2 ? '...' : '.'}${san}`;

/** "You are Black: 16 games, 8 won, 7 lost" for the opening list; '' when it was never met. */
export const meetShort = (st, id) => { const m = st.opening.meet[id]; return m ? `${pl(m.n, 'game')}: ${wl(m)}` : ''; };

const FACTS = {
  losses: st => { const f = st.facts; return f.losses < 5 ? null : `Of your ${f.losses} rapid losses, ${f.lossesUnder25} were over inside 25 moves; ${f.mated} ended in checkmate and ${f.resigned} in resignation.`
    + (f.clockMedianLeft != null ? ` In the typical loss you still had about ${f.clockMedianLeft}% of your clock left` : '') + (f.blownLeads ? `${f.clockMedianLeft != null ? ', and in' : ' In'} ${f.blownLeads} of those games you had been at least a piece ahead at some point.` : f.clockMedianLeft != null ? '.' : ''); },
  clock: st => { const f = st.facts; return f.lossesTimed < 5 ? null : `In your rapid losses that ended in mate or resignation, the median clock at the end showed ${f.clockMedianLeft}% of your time still left, and ${f.lossesWithHalfClock} of ${f.lossesTimed} such games ended with more than half of it unused. You lost on time in ${f.flagged} of ${f.losses} losses.`; },
  leads: st => { const f = st.facts; return f.blownLeads ? `You have lost ${pl(f.blownLeads, 'rapid game')} from positions in which you were at least a piece ahead.` : null; },
  halfpoints: st => { const f = st.facts; return f.stalemates + f.insufficient + f.drawsWhileAhead ? `Of your ${pl(f.draws, 'rapid draw')}, ${f.stalemates} came by stalemate and ${f.insufficient} by insufficient material; in ${f.drawsWhileAhead} you finished at least a rook ahead.` : null; },
  map: st => {
    const o = st.opening, top = x => Object.entries(x).sort((a, b) => b[1].n - a[1].n);
    if (o.white.n + o.black.n < 10) return null;
    const b = top(o.firstB).slice(0, 2), w = top(o.firstW)[0], out = [];
    if (b.length) out.push(`Across your ${o.white.n + o.black.n} rapid and blitz games, as Black you faced ${b.map(([m, r]) => `1.${m} in ${r.n}`).join(' and ')}.`);
    if (w) out.push(`As White you opened 1.${w[0]} in ${w[1].n} of ${o.white.n} games.`);
    const worst = Object.entries(o.meet).filter(([, m]) => m.n >= 6 && m.l > m.w).sort((x, y) => (y[1].l - y[1].w) / y[1].n - (x[1].l - x[1].w) / x[1].n)[0];
    if (worst) { const [id, m] = worst; out.push(`Your weakest result is ${MEET[id][0] === 'w' ? 'as White' : 'as Black'} after ${line(MEET[id][1])}${MEET[id].length > 2 ? ' and its sister lines' : ''}: ${wl(m)}.`); }
    return out.join(' ');
  },
  d4: st => { const d = st.opening.d4; return d.n < 3 ? null : `You have faced 1.d4 in ${pl(d.n, 'game')} (${wl(d)}). In ${d.nc6} of them a knight went to c6 within your first three moves, and you played ...c5 in the first five moves ${d.c5 === 1 ? 'once' : d.c5 ? d.c5 + ' times' : 'in none of them'}.`; },
};
const line = p => p.split(' ').map((m, i) => (i % 2 ? m : `${(i >> 1) + 1}.${m}`)).join(' ').replace(/\*/g, '…');

function meet(st, id) {
  const m = st.opening.meet[id];
  if (!m) return null;
  const k = MEET[id][1].split(' ').length, same = MEET[id].slice(1).every(p => p.split(' ').length === k);
  const next = same ? m.next.filter(([, r]) => r.n >= 2 || m.n < 4).slice(0, 3) : [];
  return `You have met this in ${pl(m.n, 'game')}: ${wl(m)}.` + (next.length ? ` Your replies: ${next.map(([s, r]) => `${num(k, s)} in ${r.n} (${wl(r)})`).join('; ')}.` : '');
}

function opening(st, id) {
  const y = st.opening.op[id];
  if (!y) return null;
  const parts = [['White', y.w], ['Black', y.b]].filter(x => x[1].n).map(([s, r]) => `as ${s} ${pl(r.n, 'game')} (${wl(r)})`);
  const more = h('span');
  myPuzzles().then(list => {
    const n = list.filter(p => p.opening === id && p.moveNo <= 20).length;
    if (n) more.append(' ', h('a', { href: `#/mistakes/train/op/${id}` }, `Practise your ${pl(n, 'blunder')} from these games`));
  });
  return [`${pl(y.n, 'game')}: ${parts.join('; ')}.`, more];
}

const ASK = { losses: 'to see here how your own losses came about.', map: 'to see which of these you meet most, and how you score.' };

/** A block { t: 'me', key } of the book. */
export function meBlock(key) {
  const [kind, id] = key.split(':');
  const body = st => { const c = kind === 'op' ? opening(st, id) : kind === 'meet' ? meet(st, id) : FACTS[kind](st); return c && [h('b', null, 'In your games'), h('p', null, c)]; };
  return live(body, { cls: 'me-box', none: ASK[kind] ? () => h('p', null, linkPrompt(ASK[kind])) : null });
}
