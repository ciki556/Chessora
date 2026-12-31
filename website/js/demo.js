// "Find the move that lost you the game": type a username, Stockfish finds the move that decided your last loss,
// and you play that position again. The page is demo.html: demo.html#<chesscom|lichess>/<username>
// It uses the app's own board, engine and review (../../js). demo.html has <base href="../">, so the app's file
// paths work here and a link such as #/book/... opens the app, which asks for an account.
import { h } from '../../js/util.js';
import { Chess } from '../../vendor/chess.js';
import { store } from '../../js/store.js';
import { Board } from '../../js/board.js';
import { Engine } from '../../js/engine.js';
import { analyzeGame } from '../../js/analyze.js';
import { solveBoard } from '../../js/widgets.js';
import { keepReview } from '../../js/review/saved.js';
import { explainHtml, acceptMove } from '../../js/views/mistakes.js';
import { linkedUser } from '../../js/me.js';
import { lostForm } from './lostform.js';
import { SITES, cleanName, losses, decisive, sideOf } from './lostmove.js';

const main = document.getElementById('demo');
const TRIES = 3;               // games looked through before giving up on finding one clear mistake
const kept = new Map();        // site/user -> { games, found: [{ game, p }], next }: coming back from a review does not start over

const go = (site, user) => {
  const to = `#${site}/${user}`;
  if (location.hash === to) route(); else location.hash = to;
};

function start() {
  main.append(h('div', { class: 'narrow' }, h('div', { class: 'hero' }, h('h1', null, 'Find the move that lost you the game'),
    h('p', { class: 'muted', style: { margin: 0 } }, 'Type your username. We take your last loss, find the moment it slipped away, and you play that move again.')),
  h('div', { class: 'card' }, lostForm(go))));
}

const when = g => new Date(g.end_time * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

function render(site, name) {
  const user = SITES[site] && name ? cleanName(site, name) : null;
  if (!user) { start(); return null; }
  const key = `${site}/${user.toLowerCase()}`;
  const wrap = h('div', { class: 'wrap lost' });
  main.append(wrap);
  let dead = false, engine = null, widget = null;
  const quit = () => { engine?.quit(); engine = null; };

  function trouble(title, text) {
    wrap.replaceChildren(h('div', { class: 'narrow' }, h('h1', null, title), h('p', { class: 'muted' }, text), h('div', { class: 'card' }, lostForm(go, { site, user }))));
  }

  /** Look through a loss while its moves run past on a board. Resolves to the deciding mistake or null. */
  async function inspect(g, me) {
    const c = new Chess();
    try { c.loadPgn(g.pgn); } catch (e) { console.warn('game skipped', g.url, e); return null; }
    const hist = c.history({ verbose: true }), opp = me === 'w' ? g.black : g.white;
    const holder = h('div', { class: 'lost-scan' }), bar = h('i', { style: { width: '0%' } });
    wrap.replaceChildren(h('div', { class: 'lost-wait' }, h('h1', null, 'Looking for the move'),
      h('p', { class: 'muted', role: 'status' }, `Your loss against ${opp.username} (${opp.rating}), ${when(g)}.`), h('div', { class: 'bar' }, bar), holder));
    const board = new Board(holder, { orientation: me === 'w' ? 'white' : 'black', fen: hist[0].before });
    engine ||= new Engine();
    await engine.ready;
    const search = async (fen, depth) => {
      if (dead) throw new Error('left');
      return (await engine.search(fen, { depth })).lines[0];
    };
    return decisive(await analyzeGame(g, user.toLowerCase(), search, { onPly: (i, n) => {
      if (dead) throw new Error('left');
      bar.style.width = Math.round((100 * (i + 1)) / n) + '%';
      board.setPosition(hist[i].after, { lastMove: [hist[i].from, hist[i].to] });
    } }));
  }

  async function find() {
    let k = kept.get(key);
    try {
      if (!k) {
        wrap.replaceChildren(h('div', { class: 'loading', role: 'status' }, `Reading your games from ${SITES[site].name}…`));
        const games = await losses(site, user);
        if (dead) return;
        if (!games.length) { trouble('No recent loss found', `${user} has no lost rapid, blitz or longer game to look at in the last games on ${SITES[site].name}. Bullet games are left out. Try another username.`); return; }
        kept.set(key, k = { games, next: 0, found: null });
      }
      for (let n = 0; n < TRIES && k.next < k.games.length; n++) {
        const game = k.games[k.next], me = sideOf(game, user);
        const p = await inspect(game, me);
        if (dead) return;
        k.next++;
        if (p) { k.found = { game, me, p }; quit(); show(k); return; }
      }
      trouble('No single move lost these games', 'There was no one big mistake in the losses I looked at: they slipped away little by little or were decided by the clock. Game Review in the app goes through them move by move.');
    } catch (e) {
      if (!dead) { console.error(e); trouble('That did not work', e.message); }
    } finally { quit(); }
  }

  function show(k) {
    const { game, me, p } = k.found, opp = me === 'w' ? game.black : game.white;
    const stage = h('div', { class: 'card solve-card' }), after = h('div', { class: 'lost-after', hidden: true });
    wrap.replaceChildren(h('div', { class: 'hero' }, h('h1', null, `Move ${p.moveNo} lost you this game`),
      h('p', { class: 'muted', style: { margin: 0 } }, `You were ${me === 'w' ? 'White' : 'Black'} against ${opp.username} (${opp.rating}), ${when(game)}. `, h('a', { href: game.url, target: '_blank', rel: 'noopener' }, `See it on ${SITES[site].name}`))), stage, after);
    widget?.destroy();
    widget = solveBoard(stage, { fen: p.fen, moves: [p.bestUci], explain: explainHtml(p), accept: acceptMove(p),
      prompt: `${me === 'w' ? 'White' : 'Black'} to move. You played ${p.played} here. Find something better.` },
    { onResult: r => { after.hidden = false; if (r.ok) after.querySelector('h2').textContent = r.firstTry ? 'You found it this time' : 'Now you know this one'; } });

    const more = k.next < k.games.length ? h('button', { class: 'btn sec', onclick: () => { widget?.destroy(); find(); window.scrollTo(0, 0); } }, 'Try the loss before it') : null;
    const inn = !!store.get('acct.user', null);
    after.append(h('div', { class: 'card' }, h('h2', null, 'What next?'),
      h('p', { class: 'muted' }, site === 'chesscom'
        ? 'The app does this with up to 10 of your games a day, and brings back the positions you missed until you get them right.'
        : 'The app goes through the whole game with a comment on every move, and has puzzles, openings and endgames to train.'),
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => { remember(); location.href = inn ? './' : './#/signup'; } }, inn ? 'Open the app' : 'Create an account'),
        h('button', { class: 'btn sec', onclick: () => { remember(); location.href = './#/review/' + keepReview({ pgn: game.pgn, url: game.url, me }); } }, 'Review this game in the app'), more),
      inn ? null : h('p', { class: 'small muted' }, `Your account starts with ${user} already filled in as your ${SITES[site].name} name.`)));
  }

  /** The Profile page moves this name to the account after signing up. Never touches a player who is already linked. */
  function remember() {
    const old = store.get('localProf', null);
    if (store.get('acct.user', null) || linkedUser() || (site === 'lichess' && old?.lichess_username)) return;
    store.set('localProf', site === 'chesscom' ? { ...old, chesscom_username: user, stats: null, stats_at: null } : { ...old, lichess_username: user });
  }

  const k = kept.get(key);
  if (k?.found) show(k); else { if (k) kept.delete(key); find(); }
  return () => { dead = true; quit(); widget?.destroy(); };
}

let cleanup = null;
function route() {
  cleanup?.();
  main.textContent = '';
  window.scrollTo(0, 0);
  const [site, name] = decodeURIComponent(location.hash.slice(1)).split('/');
  cleanup = render(site, name);
}
window.addEventListener('hashchange', route);
route();
