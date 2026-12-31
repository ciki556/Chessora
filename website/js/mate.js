// The end of a puzzle, as the app plays it: its own Spotlight scene (../../js/mate.js) on its own board, laid over the board of
// this page. It lives in a shadow root, so the app's styles and the page's never meet. Loaded when somebody starts to play.
import { Chess } from '../../vendor/chess.js';
import { h, setPieceSet } from '../../js/util.js';
import { Board } from '../../js/board.js';
import { mateScene, clearMate } from '../../js/mate.js';

setPieceSet('../../../img/pieces/staunty');   // the app's pictures, seen from this page
const sheets = ['../../css/style.css', '../../css/fx.css'].map(f => fetch(new URL(f, import.meta.url)).then(r => { if (!r.ok) throw new Error(f); return r.text(); }).then(t => { const s = new CSSStyleSheet(); s.replaceSync(t.replace(/@font-face\s*{[^}]*}/g, '')); return s; }));
const styles = Promise.all(sheets);
styles.catch(() => {});

/** Plays the mate from this position. { done: resolves when it is over (or skipped with a tap), clear(): takes the board away }. */
export async function spotlight(into, fen, side, uci) {
  const css = await styles, m = new Chess(`${fen} ${side} - - 0 1`).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' });
  const host = h('div', { class: 'mate-host', 'aria-hidden': 'true' }), root = host.attachShadow({ mode: 'open' }), box = h('div', { style: { position: 'absolute', inset: 0 } });
  root.adoptedStyleSheets = css; root.append(box); into.append(host);
  const board = new Board(box, { fen: m.before, coords: false, wrap: false });
  board.root.style.borderRadius = '12px';
  return { done: mateScene(board, m, { style: 'spot', won: true }), clear() { clearMate(board); host.remove(); } };
}
