// The playable mate in two. Legal moves and answers are worked out in advance (tools/puzzles.mjs), so no chess library is loaded.
import { PUZZLES } from './puzzles.js';
const NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const SQ = [...Array(64)].map((_, i) => 'abcdefgh'[i % 8] + (8 - (i >> 3)));
const parse = fen => { const o = {}; let i = 0; for (const c of fen) if (c === '/') continue; else if (c > '0' && c < '9') i += +c; else o[SQ[i++]] = c; return o; };
const tell = what => dispatchEvent(new CustomEvent('chessora-puzzle', { detail: what }));   // the knight watches (guide.js)
const wait = ms => new Promise(r => setTimeout(r, ms));

export function startPuzzles() {
  const board = document.getElementById('board'), status = document.getElementById('status'), next = document.getElementById('nextPuzzle'), hint = document.getElementById('hint');
  const men = document.createElement('div'); men.className = 'men';
  const cells = {};
  SQ.forEach((s, i) => { const b = document.createElement('button'); b.type = 'button'; if ((i + (i >> 3)) % 2) b.className = 'd'; b.tabIndex = i === 52 ? 0 : -1; b.onclick = () => tap(s); cells[s] = b; board.append(b); });
  board.append(men);
  board.addEventListener('keydown', e => {
    const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[e.key], i = SQ.findIndex(s => cells[s] === document.activeElement);
    if (!d || i < 0) return;
    e.preventDefault();
    const j = i + d; if (j < 0 || j > 63 || (Math.abs(d) === 1 && (i >> 3) !== (j >> 3))) return;
    cells[SQ[i]].tabIndex = -1; cells[SQ[j]].tabIndex = 0; cells[SQ[j]].focus();
  });

  let n = 0, step = 0, sel = null, busy = false, pos = {}, imgs = {}, last = [], turn = 0, slipped = false, scene = null, app = null;
  const P = () => PUZZLES[n], S = () => P().steps[step];
  const say = (t, c = '') => { status.textContent = t; status.className = 'status ' + c; };
  const put = (img, s) => { const i = SQ.indexOf(s); img.style.transform = `translate(${(i % 8) * 100}%, ${(i >> 3) * 100}%)`; };
  function marks(extra = {}) {
    const to = sel ? S().legal[sel] || [] : [];
    for (const s of SQ) {
      const c = cells[s], p = pos[s];
      for (const k of ['last', 'sel', 'to', 'full', 'good', 'bad']) c.classList.remove(k);
      if (last.includes(s)) c.classList.add('last');
      if (s === sel) c.classList.add('sel');
      if (to.includes(s)) c.classList.add('to', ...(p ? ['full'] : []));
      if (extra[s]) c.classList.add(extra[s]);
      c.setAttribute('aria-label', s + (p ? `, ${p < 'a' ? 'white' : 'black'} ${NAMES[p.toLowerCase()]}` : ', empty') + (s === sel ? ', selected' : to.includes(s) ? ', can move here' : ''));
    }
  }
  function set(fen) {
    pos = parse(fen); men.textContent = ''; imgs = {};
    for (const [s, p] of Object.entries(pos)) { const i = new Image(); i.alt = ''; i.src = `assets/pieces/${p < 'a' ? 'w' : 'b'}${p.toUpperCase()}.svg`; put(i, s); imgs[s] = i; men.append(i); }
  }
  async function move(u, fen) {       // slide the piece, then set the exact position (promotions, captures)
    const a = u.slice(0, 2), b = u.slice(2);
    imgs[b]?.remove(); const i = imgs[a]; men.append(i); void i.offsetWidth; put(i, b);
    last = [a, b]; pos = parse(fen); marks();
    await wait(260);
    set(fen);
  }
  function load(k) {
    turn++; scene?.clear(); scene = null; n = k % PUZZLES.length; step = 0; sel = null; busy = false; slipped = false;
    last = [P().last.slice(0, 2), P().last.slice(2)];
    set(S().fen); marks(); hint.hidden = false;
    say(`${P().side === 'w' ? 'White' : 'Black'} to move. Tap a piece, then its square.`);
  }
  async function play(u) {
    const mine = turn, ans = S().right[u];
    busy = true; sel = null;
    if (!ans) {
      slipped = true; tell('wrong');
      marks({ [u.slice(0, 2)]: 'bad', [u.slice(2)]: 'bad' });
      say(step ? 'That lets the king out. There is a mate here.' : 'Not that one. Which check leaves no good answer?', 'no');
      await wait(750); if (mine !== turn) return;
      marks(); busy = false; return;
    }
    if (step === 1) {                 // the last move is the app's own Spotlight scene; without it the piece simply slides
      hint.hidden = true;
      const show = await app?.then(a => a.spotlight(board, S().fen, P().side, u)).catch(e => { console.warn('no mate scene:', e.message); });
      if (mine !== turn) return show?.clear();
      scene = show; marks();
      await show?.done; if (mine !== turn) return;
    }
    await move(u, ans[0]); if (mine !== turn) return;
    marks({ [u.slice(2)]: 'good' });
    if (step === 1) { tell('mate'); hint.hidden = true; say(slipped ? `${ans[1]} Checkmate.` : `${ans[1]} Checkmate, first try.`, 'ok'); return; }
    const [fen, san, r] = S().reply;
    say(`${ans[1]} Yes. Now finish it.`, 'ok');
    await wait(520); if (mine !== turn) return;
    await move(r, fen); if (mine !== turn) return;
    step = 1; marks(); busy = false; tell('half');
    say(`${ans[1]} ${san} Now finish it.`, 'ok');
  }
  function tap(s) {
    app ??= import('./mate.js');
    if (busy) return;
    if (sel && S().legal[sel]?.includes(s)) return play(sel + s);
    sel = s !== sel && S().legal[s] ? s : null;
    marks();
  }
  next.onclick = () => load(n + 1);
  hint.onclick = () => { if (!busy) { slipped = true; app ??= import('./mate.js'); play(Object.keys(S().right)[0]); } };
  load(0);
}
