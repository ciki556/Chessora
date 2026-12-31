// What the knight says about a move. Every sentence is read off the board or the engine line, never guessed.
// Texts are HTML strings made only of fixed words, squares and moves (no player names), so they are safe to insert.
import { Chess } from '../../vendor/chess.js';
import { play, gain, motifOf } from '../analyze.js';
import { VAL, BAD, hanging, passTurn, see } from './core.js';
import { pieceName, plural } from '../util.js';

const TITLE = {
  brilliant: 'is brilliant', great: 'is a great move', best: 'is best', excellent: 'is excellent', good: 'is good', book: 'is a book move',
  forced: 'is forced', inaccuracy: 'is an inaccuracy', mistake: 'is a mistake', miss: 'is a miss', blunder: 'is a blunder',
};
const name = t => pieceName[t], other = c => (c === 'w' ? 'b' : 'w');
const b_ = s => `<b>${s}</b>`;
const Up = s => s[0].toUpperCase() + s.slice(1);
/** Words for a side: the reader ("you"), their opponent, or White / Black when we do not know who is reading. */
function who(color, me) {
  if (!me) { const n = color === 'w' ? 'White' : 'Black'; return { s: n, of: n + '’s', has: n + ' has', had: n + ' had', is: n + ' is' }; }
  return color === me ? { s: 'you', of: 'your', has: 'you have', had: 'you had', is: 'you are' }
    : { s: 'your opponent', of: 'your opponent’s', has: 'your opponent has', had: 'your opponent had', is: 'your opponent is' };
}

/** Enemy pieces the moved piece now attacks that are worth attacking: the king, something dearer, or something undefended. */
function targets(c, m) {
  const foe = other(m.color), out = [];
  for (const row of c.board()) for (const p of row) {
    if (!p || p.color !== foe || p.type === 'p' || !c.attackers(p.square, m.color).includes(m.to)) continue;
    if (p.type === 'k' || VAL[p.type] > VAL[m.piece] || !c.attackers(p.square, foe).length) out.push(p);
  }
  return out.sort((x, y) => (y.type === 'k') - (x.type === 'k') || VAL[y.type] - VAL[x.type]);
}
const pawnsOn = (c, file) => c.board().flat().filter(p => p && p.type === 'p' && p.square[0] === file);
function passed(c, sq, color) {
  const f = sq.charCodeAt(0), r = +sq[1];
  return !c.board().flat().some(p => p && p.type === 'p' && p.color !== color && Math.abs(p.square.charCodeAt(0) - f) <= 1 && (color === 'w' ? +p.square[1] > r : +p.square[1] < r));
}

/** What a move does, most important first: whole sentences starting with "It". prev: the move before it. */
export function facts(m, prev = null, endgame = false) {
  const c = new Chess(m.after), c0 = new Chess(m.before), out = [], no = +m.before.split(' ')[5];
  if (c.isCheckmate()) return ['It is checkmate.'];
  const safe = see(c, m.to) < 1;
  if (m.san.startsWith('O-O')) out.push('It tucks the king away and brings a rook into the game.');
  if (m.promotion) out.push(`It turns the pawn into a ${name(m.promotion)}.`);
  if (m.captured) {
    const g = see(c0, m.to), v = VAL[m.captured];
    if (prev?.captured && prev.to === m.to) out.push(`It takes back on ${m.to}.`);
    else if (g >= v) out.push(`It takes the ${name(m.captured)} on ${m.to} for nothing.`);
    else if (g > 0) out.push(`It wins material: a ${name(m.captured)} for a ${name(m.piece)}.`);
    else if (g === 0) out.push(m.captured === m.piece ? `It trades ${m.piece === 'q' ? 'queens' : name(m.piece) + 's'}.` : `It trades a ${name(m.piece)} for a ${name(m.captured)}.`);
  }
  const t = targets(c, m), at = p => (p.type === 'k' ? 'the king' : `the ${name(p.type)} on ${p.square}`);
  if (safe && t.length > 1) out.push(`It attacks ${at(t[0])} and ${at(t[1])} at the same time.`);
  else if (c.inCheck()) out.push('It gives check.');
  else if (safe && t.length) out.push(`It attacks ${at(t[0])}${VAL[t[0].type] <= VAL[m.piece] ? ', which nothing defends' : ''}.`);
  const pass = passTurn(m.before), old = pass ? hanging(pass, 1) : {};
  if (Object.keys(old).length) {
    const now = hanging(c, 1);
    if (old[m.from] && !now[m.to] && !m.captured) out.push(`It gets the ${name(m.piece)} out of danger.`);
    else { const saved = Object.keys(old).find(sq => sq !== m.from && !now[sq] && c.get(sq)?.color === m.color); if (saved && !m.captured && !c.inCheck()) out.push(`It takes care of the ${name(c.get(saved).type)} on ${saved}, which was under attack.`); }
  }
  const home = m.color === 'w' ? '1' : '8';
  if ('nb'.includes(m.piece) && m.from[1] === home && m.to[1] !== home && no <= 15) out.push(`It develops the ${name(m.piece)}.`);
  if (m.piece === 'p' && ['e4', 'd4', 'e5', 'd5'].includes(m.to) && no <= 10 && !m.captured) out.push('It puts a pawn in the centre.');
  if (m.piece === 'r' && m.from[0] !== m.to[0] && !pawnsOn(c, m.to[0]).length) out.push(`It puts the rook on the open ${m.to[0]}-file.`);
  if (m.piece === 'p' && !m.promotion && (m.color === 'w' ? +m.to[1] >= 5 : +m.to[1] <= 4) && passed(c, m.to, m.color)) out.push('It pushes a passed pawn, which no enemy pawn can stop.');
  if (m.piece === 'k' && endgame && !/q/i.test(m.after.split(' ')[0]) && !m.san.startsWith('O-O')) {
    const mid = s => Math.max(Math.abs(s.charCodeAt(0) - 100.5), Math.abs(+s[1] - 4.5));
    if (mid(m.to) < mid(m.from)) out.push('It brings the king towards the middle, where it belongs in an endgame.');
  }
  return out;
}

const STATE = w => (w >= 85 ? 'winning' : w >= 62 ? 'better' : w > 38 ? 'level' : w > 15 ? 'worse' : 'lost');
function swing(p, us) {
  const x = STATE(p.wb), y = STATE(p.wa);
  if (x === y) return '';
  const to = { better: 'one that is only better', level: 'a level one', worse: 'a worse one', lost: 'a lost one' };
  return x === 'lost' || !to[y] ? '' : `That turns ${us.of} ${x} position into ${to[y]}.`;
}

/** Why a move is bad: what the answer is, or what was there instead. */
export function trouble(p, me) {
  const { m, b, a } = p, foe = who(other(m.color), me), us = who(m.color, me);
  const c = new Chess(m.after);
  if (c.isStalemate()) return `It is stalemate: ${foe.has} no legal move, so the game is a draw.`;
  if (c.isInsufficientMaterial()) return 'Not enough pieces are left to give mate, so the game is a draw.';
  const reply = play(m.after, a.pv, 5), r = reply[0], best = play(m.before, b.pv, 1)[0];
  const it = r?.captured ? `the ${name(r.captured)} on ${r.to}` : '';
  const R = r ? b_(r.san) : '', costs = gain(reply) - (m.captured ? VAL[m.captured] : 0);
  switch (motifOf({ fen: m.before, playedUci: p.uci, before: b, after: a })) {
    case 'missed_mate': return `There was a forced mate in ${b.mate}, starting with ${b_(best.san)}.`;
    case 'allowed_mate': return a.mate === 1 ? `Now ${R} is checkmate.` : `Now ${foe.has} a forced mate in ${a.mate}, starting with ${R}.`;
    case 'moved_into': return `The ${name(m.promotion || m.piece)} can be taken on ${m.to} with ${R}.`;
    case 'ignored_threat': return `${Up(it)} was already under attack, and now ${R} takes it.`;
    case 'removed_guard': return `The ${name(m.piece)} was guarding ${it}. Now ${R} takes it.`;
    case 'left_hanging': return `Nothing defends ${it}, so ${R} takes it.`;
    case 'missed_capture': return `${Up(us.s)} could have taken the ${name(best.captured)} on ${best.to} for nothing with ${b_(best.san)}.`;
    case 'missed_tactic': return `${b_(best.san)} would have won material. ${facts(best)[0] || ''}`;
    case 'castle': return `It was time to castle.${p.lost >= 10 && R ? ` ${R} is a strong answer.` : ''}`;
    case 'punished':
      if (m.captured && r.to === m.to && costs < 1) return `After ${R} the trade is good for ${foe.s}.`;
      return `${foe.has[0].toUpperCase() + foe.has.slice(1)} a strong answer in ${R}${costs >= 1 ? `, which wins about ${plural(costs, 'point')} of material` : ''}.`;
    default: return R ? `No piece is lost at once, but ${p.lost >= 10 ? `${R} is a strong answer` : `after ${R} the position is less comfortable`}.` : '';
  }
}

const pickBy = (i, a) => a[i % a.length];
const secs = s => (s < 1 ? 'less than a second' : plural(Math.round(s), 'second'));
const clockText = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const FAST = 5;
const rushed = p => p.time && p.time.spent <= FAST && p.time.left >= 60;
/** What the clock says about a bad move. */
function hurry(p, us) {
  if (!p.time) return '';
  if (p.time.left < 20) return `${Up(us.s)} had only ${secs(p.time.left)} left on the clock.`;
  return rushed(p) ? `${Up(us.s)} played it in ${secs(p.time.spent)}, with ${clockText(p.time.left)} still on the clock.` : '';
}

/**
 * The knight's comment on one labelled move (core.derive). me: 'w' | 'b' | null.
 * Returns { title, text, face }.
 */
export function comment(p, { me = null, prev = null, opening = null } = {}) {
  const { m, b, a, kind, i } = p, mine = !me || m.color === me;
  const us = who(m.color, me), foe = who(other(m.color), me);
  const f = facts(m, prev, p.phase === 'endgame'), first = n => f.slice(0, n).join(' ');
  const out = [];
  let face = 'calm';
  const best = play(m.before, b.pv, 1)[0];
  if (BAD.includes(kind) || kind === 'inaccuracy') {
    face = kind === 'inaccuracy' ? 'think' : mine ? 'worried' : 'wow';
    if (kind === 'miss') out.push(b.mate > 0 ? '' : `${Up(foe.s)} had just slipped, and this lets it go.`);
    out.push(trouble(p, me));
    if (kind !== 'inaccuracy') out.push(swing(p, us));
    if (best && best.lan !== m.lan) {
      const why = facts(best, prev, p.phase === 'endgame')[0];
      if (!out.join(' ').includes(b_(best.san))) out.push(`Better was ${b_(best.san)}.${why ? ' ' + why : ''}`);
    }
    if (kind !== 'inaccuracy') out.push(hurry(p, us));
  } else if (f[0] === 'It is checkmate.') { face = mine ? 'happy' : 'worried'; out.push(mine && me ? 'Checkmate! That is how you finish a game.' : 'Checkmate. The game is over.'); }
  else if (kind === 'brilliant') {
    face = 'wow';
    const gone = Object.keys(hanging(new Chess(m.after), 2)), line = play(m.after, a.pv, 2);
    const sq = gone.includes(m.to) ? m.to : gone[0], t = new Chess(m.after).get(sq)?.type;
    out.push(`${Up(us.s)} offered a ${name(t || m.piece)}, and it works!`);
    out.push(line[0]?.captured && line[0].to === sq && line[1] ? `If ${foe.s === 'you' ? 'you take' : foe.s + ' takes'} with ${b_(line[0].san)}, ${b_(line[1].san)} is the point.` : `Taking it does not help ${foe.s}.`);
    out.push(first(1));
  } else if (kind === 'great') { face = 'happy'; out.push(first(2), 'Every other move was clearly worse.'); }
  else if (kind === 'book') { out.push(first(2) || 'A well-known move.'); if (opening) out.push(`This is the ${opening.replace(/^\S+ /, '').replace(/&/g, '&amp;').replace(/</g, '&lt;')}.`); }
  else if (kind === 'forced') { out.push(`${Up(us.had)} no other legal move.`, first(1)); }
  else {
    face = kind === 'best' && mine ? 'happy' : 'calm';
    out.push(first(2) || pickBy(i, p.wb < 10 ? ['There was not much left to save here.', 'The position is already lost, and no move changes that.'] : ['A useful quiet move.', 'It keeps the position in order.', 'Nothing flashy, and nothing wrong with it.']));
    if (kind === 'good' && best && best.lan !== m.lan) out.push(`${b_(best.san)} was a little stronger.`);
  }
  if (a.mate < 0 && !BAD.includes(kind)) out.push(`${Up(us.has)} a forced mate in ${-a.mate}.`);
  return { title: `${m.san} ${TITLE[kind]}`, text: out.filter(Boolean).join(' '), face };
}

/** The comment when the reader tries a move of their own in place of the one played. ok: good enough to accept. */
export function retryComment(p, me) {
  const ok = !BAD.includes(p.kind) && p.kind !== 'inaccuracy';
  if (ok) return { ok, face: 'happy', title: `${p.m.san} ${TITLE[p.kind]}`, text: `That is the idea. ${facts(p.m)[0] || ''}` };
  return { ok, face: 'worried', title: `${p.m.san} ${TITLE[p.kind]}`, text: `${trouble(p, me)} Try something else.` };
}

/** The knight's opening words on the report page. r: derive() result. */
export function summary(r, { me, result }) {
  const out = [], face = { v: 'calm' };
  const acc = c => Math.round(r[c].acc ?? 0) + '%';
  if (me) {
    const won = result === (me === 'w' ? '1-0' : '0-1'), draw = result === '1/2-1/2', a = r[me].acc ?? 0;
    face.v = won ? 'happy' : a < 65 ? 'think' : 'calm';
    out.push(won ? pickBy(Math.round(a), ['Well played, you won!', 'A win. Nice!']) : draw ? 'A draw. Half a point each.' : result === '*' ? 'Let’s look at this one.' : 'You lost this one. That is where the lessons are.');
    out.push(`Your accuracy was ${b_(acc(me))}, your opponent’s ${b_(acc(other(me)))}.`);
  } else out.push(`White played with ${b_(acc('w'))} accuracy, Black with ${b_(acc('b'))}.`);
  const mine = r.plies.filter(p => (!me || p.m.color === me)), worst = mine.filter(p => BAD.includes(p.kind)).sort((x, y) => y.lost - x.lost)[0];
  const shine = mine.find(p => p.kind === 'brilliant') || mine.find(p => p.kind === 'great');
  const at = p => `move ${p.m.before.split(' ')[5]}, ${b_(p.m.san)}`;
  if (shine) out.push(`I liked ${at(shine)}.`);
  if (worst) out.push(`The biggest slip was ${at(worst)}. ${swing(worst, who(worst.m.color, me)).replace('That turns', 'It turned')}`);
  else if (mine.length > 5) out.push(me ? 'You made no serious mistakes.' : 'Neither side made a serious mistake.');
  return { text: out.join(' ').trim(), face: face.v };
}

/** The moves that changed the game most, in game order: [{ i, m, kind, from, to }], winning chances for `me` (or for the player who moved). */
export function turningPoints(r, me, max = 4) {
  return r.plies.filter(p => BAD.includes(p.kind)).sort((x, y) => y.lost - x.lost).slice(0, max).sort((x, y) => x.i - y.i).map(p => {
    const flip = me && p.m.color !== me;
    return { i: p.i, m: p.m, kind: p.kind, from: Math.round(flip ? 100 - p.wb : p.wb), to: Math.round(flip ? 100 - p.wa : p.wa) };
  });
}
/** What the reader should work on after this game: { motif, n, of, fast }, or null without serious mistakes. */
export function lesson(r, me) {
  const bad = r.plies.filter(p => p.m.color === me && BAD.includes(p.kind));
  if (!bad.length) return null;
  const motif = mainMotif(r, me);
  return { motif, of: bad.length, n: bad.filter(p => kindOf(p) === motif).length, fast: bad.filter(rushed).length, fastSecs: FAST };
}
export const kindOf = p => (p.a.pv.length && p.b.pv.length ? motifOf({ fen: p.m.before, playedUci: p.uci, before: p.b, after: p.a }) : null);

/** The kind of mistake the reader made most in this game (a key of MOTIFS), or null. */
export function mainMotif(r, me) {
  const n = {};
  for (const p of r.plies) if (p.m.color === me && BAD.includes(p.kind) && p.a.pv.length && p.b.pv.length) { const k = motifOf({ fen: p.m.before, playedUci: p.uci, before: p.b, after: p.a }); n[k] = (n[k] || 0) + p.lost; }
  return Object.entries(n).sort((x, y) => y[1] - x[1])[0]?.[0] || null;
}

/** Text for the voice: no tags, and moves in words. */
export function sayable(html) {
  const P = { N: 'knight', B: 'bishop', R: 'rook', Q: 'queen', K: 'king' };
  return html.replace(/<[^>]+>/g, '').replace(/&amp;/g, 'and').replace(/&lt;/g, '')
    .replace(/\bO-O-O\b/g, 'castling long').replace(/\bO-O\b/g, 'castling short')
    .replace(/\b([NBRQK])?([a-h])?([1-8])?(x)?([a-h][1-8])(?:=([NBRQ]))?([+#])?/g, (_, p, f, r, x, to, pr, c) =>
      [p && P[p], f, r, x && 'takes', to, pr && 'makes a ' + P[pr], c === '+' ? 'check' : c === '#' ? 'checkmate' : ''].filter(Boolean).join(' '));
}
