// Checks the menu pictures: node --experimental-default-type=module tools/check_pictures.mjs
import { readFileSync } from 'node:fs';
import { Chess } from '../vendor/chess.js';
const src = readFileSync(new URL('../js/pictures.js', import.meta.url), 'utf8');
const P = new Function('return ' + src.match(/export const PICTURES = (\{[\s\S]*?\n\});/)[1])();
const cats = Object.keys(JSON.parse(readFileSync(new URL('../data/puzzles.json', import.meta.url), 'utf8')).cats);
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('BAD', m); } };
for (const c of cats) ok(P[c], 'no picture for ' + c);
const play = (g, m) => g.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: 'q' });
// Fewest moves in which White, following the arrows, always mates (whatever Black answers).
const forced = (fen, line) => {
  const g = new Chess(fen);
  try { play(g, line[0]); } catch { return false; }
  if (line.length === 1) return g.isCheckmate();
  const rs = g.moves({ verbose: true });
  return rs.length > 0 && rs.every(r => { const k = new Chess(g.fen()); k.move(r); return forced(k.fen(), line.slice(1)); });
};
for (const [k, p] of Object.entries(P)) {
  const g = new Chess(p.fen), n = p.n || 8, at = p.at || 'a1', x0 = at.charCodeAt(0), y0 = +at[1];
  ok(x0 - 97 + n <= 8 && y0 - 1 + n <= 8, k + ' crop');
  const other = new Chess(p.fen.replace(/ [wb] /, g.turn() === 'w' ? ' b ' : ' w ').replace(/ \S+ - 0 1$/, ' - - 0 1'));
  ok(!other.isCheck(), k + ' side not to move is in check');
  for (const s of [...(p.hot || []), ...(p.arrows || []).flatMap(a => [a.slice(-4, -2), a.slice(-2)])]) ok(s.charCodeAt(0) - x0 < n && s.charCodeAt(0) >= x0 && +s[1] >= y0 && +s[1] - y0 < n, k + ' outside ' + s);
  for (const a of (p.arrows || [])) if (!/^[gor][234]/.test(a)) {
    const from = a.slice(-4, -2), to = a.slice(-2), pc = g.get(from);
    ok(pc, k + ' nothing on ' + from);
    if (a[0] === 'g') { const t = new Chess(p.fen); try { play(t, from + to); } catch { ok(false, k + ' illegal ' + a); } }
  }
}
for (const k of ['mate1', 'mate2', 'mate3', 'verylong', 'backrank', 'smothered', 'quiet']) ok(forced(P[k].fen, P[k].arrows.map(a => a.slice(-4))), k + ' does not mate by the arrows');
for (const k of ['fork', 'doublecheck', 'skewer']) ok(new Chess(P[k].fen).isCheck(), k + ' is not check');
ok(new Chess(P.doublecheck.fen).attackers('e8', 'w').length === 2, 'double check');
ok(!new Chess(P.pin.fen).moves({ square: 'c6' }).length, 'pin');
ok(P.deflection && (() => { const g = new Chess(P.deflection.fen); play(g, 'd8g5'); play(g, 'e4e8'); return g.isCheckmate(); })(), 'deflection');
ok((() => { const g = new Chess(P.intermezzo.fen); play(g, 'e3e8'); return g.isCheck() && g.moves().every(m => { const k = new Chess(g.fen()); k.move(m); try { play(k, 'c6d4'); return true; } catch { return false; } }); })(), 'intermezzo');
const queens = (fen, line) => { const g = new Chess(fen); play(g, line[0]); return g.moves().every(m => { const k = new Chess(g.fen()); k.move(m); return line.length > 1 ? k.get(line[0].slice(2)) && queens(k.fen(), line.slice(1)) : k.get(line[0].slice(2))?.type === 'q'; }); };
ok(queens(P.long.fen, P.long.arrows.map(a => a.slice(-4))), 'long: the pawn can be stopped');
const after = (k, wins) => { const g = new Chess(P[k].fen); P[k].arrows.forEach(a => play(g, a.slice(-4))); return wins(g); };
ok(after('gym_tactical', g => !g.board().flat().some(x => x?.type === 'r')), 'gym_tactical does not win the rook');
ok(after('gym_response', g => g.isCheckmate()), 'gym_response is not mate');
ok(P.gym_blind.arrows.every(a => { const [f, t] = [a.slice(-4, -2), a.slice(-2)], d = [Math.abs(f.charCodeAt(0) - t.charCodeAt(0)), Math.abs(f[1] - t[1])]; return d[0] * d[1] === 2; }), 'gym_blind: not knight moves');
ok(!new Chess(P.gym_efficiency.fen).attackers('e5', 'b').length, 'gym_efficiency: the knight is defended');
ok(new Chess(P.day_vision.fen).moves({ square: 'd4', verbose: true }).map(m => m.to).sort().join() === P.day_vision.dots.slice().sort().join(), 'day_vision dots');
ok((() => { const g = new Chess(P.day_safety.fen); play(g, 'd1g4'); return play(g, 'h5g4').captured === 'q'; })(), 'day_safety');
console.log(bad ? bad + ' problems' : 'all pictures check out');
