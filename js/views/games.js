// My Games: recent games from chess.com or Lichess + a mistake log that turns reviews into training tasks.
import { h, toast, modal } from '../util.js';
import { store, touchToday, dayKey } from '../store.js';
import { accounts } from '../accounts.js';
import * as lichess from '../lichess.js';
import { openReview, savedGame } from '../review/saved.js';
import { tapeScene } from '../scenes.js';

// Mistake categories and where each one is trained on this site.
export const LEAKS = [
  { id: 'hung', name: 'Left a piece hanging / missed a one-move threat', fix: [['#/book/safety-check', 'The safety check'], ['#/safety', 'Blunder Check drills']] },
  { id: 'tactic', name: 'Missed a tactic I could have played', fix: [['#/book/tactical-motifs', 'Tactical motifs'], ['#/puzzles', 'Puzzles']] },
  { id: 'count', name: 'Miscounted a capture sequence', fix: [['#/book/counting', 'Counting attackers and defenders'], ['#/safety/count', 'Checks & captures drill']] },
  { id: 'calc', name: 'Calculated a line wrongly / missed the reply', fix: [['#/book/calculation', 'Calculating a line'], ['#/puzzles/long/blind', 'Blind puzzles']] },
  { id: 'trade', name: 'Bad trade (or avoided a good one)', fix: [['#/book/when-to-trade', 'When to trade']] },
  { id: 'opening', name: 'Opening: broke a principle or walked into a trap', fix: [['#/book/opening-principles', 'Opening principles'], ['#/spar', 'Sparring']] },
  { id: 'attack', name: 'My attack ran out of steam', fix: [['#/book/attack', 'How to think when you attack']] },
  { id: 'defence', name: 'Collapsed under the opponent\'s attack', fix: [['#/book/defence', 'Facing an aggressive opponent']] },
  { id: 'plan', name: 'Had no plan / drifted in a quiet position', fix: [['#/book/passive-opponent', 'Making progress against a passive opponent'], ['#/book/piece-activity', 'Reading what a piece is worth']] },
  { id: 'convert', name: 'Failed to win a won game (incl. stalemate)', fix: [['#/book/technique', 'Converting an advantage'], ['#/endgames', 'Endgame Trainer']] },
  { id: 'endgame', name: 'Did not know the endgame', fix: [['#/book', 'Endgame chapters'], ['#/endgames', 'Endgame Trainer']] },
  { id: 'time', name: 'Time trouble or moved too fast', fix: [['#/book/time-management', 'Time in a 10-minute game']] },
];

function logForm(prefill, onSave) {
  const type = h('select', null, LEAKS.map(l => h('option', { value: l.id }, l.name)));
  const phase = h('select', null, ['opening', 'middlegame', 'endgame'].map(p => h('option', { value: p }, p)));
  const moveNo = h('input', { type: 'number', min: 1, max: 200, placeholder: 'move', style: { width: '90px' } });
  const url = h('input', { type: 'text', placeholder: 'game link (optional)', style: { width: '100%' }, value: prefill?.url || '' });
  const note = h('textarea', { placeholder: 'What happened, in your own words — and what you should have asked yourself. One sentence is enough.' });
  const m = modal(h('div', null,
    h('h2', { style: { marginTop: 0 } }, 'Log a mistake'),
    h('p', { class: 'muted small' }, 'One entry per mistake that changed the game. Two or three per game is plenty.'),
    h('div', { class: 'label' }, 'What kind of mistake?'), type,
    h('div', { class: 'row', style: { margin: '10px 0' } }, h('div', null, h('div', { class: 'label' }, 'Phase'), phase), h('div', null, h('div', { class: 'label' }, 'Move no.'), moveNo)),
    h('div', { class: 'label' }, 'Game'), url,
    h('div', { class: 'label', style: { marginTop: '10px' } }, 'Note'), note,
    h('div', { class: 'controls' }, h('button', { class: 'btn', onclick: () => {
      store.push('log', { d: dayKey(), type: type.value, phase: phase.value, move: Number(moveNo.value) || null, url: url.value.trim(), note: note.value.trim(), opening: prefill?.opening || '' }, 2000);
      touchToday('review');
      m.close(); toast('Logged'); onSave();
    } }, 'Save'), h('button', { class: 'btn sec', onclick: () => m.close() }, 'Cancel'))));
}

const SITES = { chesscom: 'chess.com', lichess: 'Lichess' };
async function fetchGames(user, site) {
  if (site === 'lichess') {
    const [games, p] = await Promise.all([lichess.recentGames(user, { max: 30, limit: 40 }), lichess.player(user).catch(() => null)]);
    return { games, last: k => p?.ratings[k]?.rating };
  }
  const base = 'https://api.chess.com/pub/player/' + encodeURIComponent(user.toLowerCase());
  const arch = await (await fetch(base + '/games/archives')).json();
  if (!arch.archives?.length) return { games: [], last: () => null };
  const months = arch.archives.slice(-2).reverse();
  const games = [];
  for (const m of months) {
    const j = await (await fetch(m)).json();
    games.push(...(j.games || []));
    if (games.length >= 40) break;
  }
  let stats = null;
  try { stats = await (await fetch(base + '/stats')).json(); } catch { /* optional */ }
  games.sort((a, b) => b.end_time - a.end_time);
  return { games: games.slice(0, 30), last: k => stats?.['chess_' + k]?.last?.rating };
}

const openingName = g => {
  if (g.opening) return g.opening;
  const m = (g.eco || '').match(/openings\/(.+)$/);
  return m ? m[1].replace(/-\d.*$/, '').replace(/-/g, ' ') : '—';
};

// Time-control icons in the style chess.com uses: green stopwatch, yellow bolt, yellow bullet, daily sun.
const TYPE_ICONS = {
  rapid: ['#81b64c', '<circle cx="12" cy="13.7" r="7.6" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M8.7 1.6h6.6v2.6h-1.9v2h-2.8v-2H8.7z" fill="currentColor"/><path d="M12 9.2l1.5 4.6a1.55 1.55 0 1 1-3 0z" fill="currentColor"/>'],
  blitz: ['#f0b400', '<path d="M14.8 1.5L4.6 13.6h6.1L9 22.5l10.4-12.6h-6.2z" fill="currentColor"/>'],
  bullet: ['#e0a100', '<path d="M21.6 2.4c-5.2-.3-9.3 1.3-12.4 4.4l-2.6 2.6 8 8 2.6-2.6c3.1-3.1 4.7-7.2 4.4-12.4zM5.3 10.7l-2.9 2.9 8 8 2.9-2.9z" fill="currentColor"/>'],
  daily: ['#f0a020', '<circle cx="12" cy="12" r="4.8" fill="currentColor"/><path d="M12 1.6v3.2M12 19.2v3.2M1.6 12h3.2M19.2 12h3.2M4.65 4.65l2.26 2.26M17.1 17.1l2.25 2.25M4.65 19.35l2.26-2.26M17.1 6.9l2.25-2.25" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'],
};
function typeIcon(type) {
  const [color, svg] = TYPE_ICONS[type] || TYPE_ICONS.rapid;
  return h('span', { class: 'g-type', role: 'img', 'aria-label': type, title: type, style: { color }, html: `<svg viewBox="0 0 24 24" aria-hidden="true">${svg}</svg>` });
}
const DRAWS = { agreed: 'by agreement', repetition: 'by repetition', stalemate: 'by stalemate', insufficient: 'not enough material', '50move': '50-move rule', timevsinsufficient: 'time v not enough material' };
const LOSSES = { resigned: 'by resignation', checkmated: 'by checkmate', timeout: 'on time', abandoned: 'game abandoned' };
/** ['win' | 'draw' | 'loss', in words] for the player whose side is `me`. */
function outcome(me, opp) {
  if (me.result === 'win') return ['win', ['Won', LOSSES[opp.result]].filter(Boolean).join(' ')];
  if (DRAWS[me.result]) return ['draw', 'Draw, ' + DRAWS[me.result]];
  if (me.result === 'draw') return ['draw', 'Draw'];
  return ['loss', ['Lost', LOSSES[me.result]].filter(Boolean).join(' ')];
}
/** chess.com's time control ("600", "180+2", "1/86400") in words. */
function clock(tc = '') {
  if (tc.includes('/')) { const d = Math.round(tc.split('/')[1] / 86400); return `${d} day${d === 1 ? '' : 's'} a move`; }
  const [base, inc] = tc.split('+').map(Number);
  if (!base) return null;
  return (base < 60 ? `${base} s` : `${+(base / 60).toFixed(1)} min`) + (inc ? ` + ${inc} s a move` : '');
}
const moveCount = pgn => Number([...(pgn || '').replace(/^\[.*$/gm, '').replace(/\{[^}]*\}/g, '').matchAll(/(\d+)\.\s/g)].at(-1)?.[1]) || null;
const acc = v => (typeof v === 'number' ? v.toFixed(1) : null);

/** One game: a line to scan; tapping it opens the details, the review tick and the links. */
function gameRow(g, user, { isReviewed, setReviewed, onLog }) {
  const white = g.white.username.toLowerCase() === user.toLowerCase();
  const me = white ? g.white : g.black, opp = white ? g.black : g.white;
  // chess.com's accuracy, or the one from this site's own Game Review
  const own = g.accuracies ? null : savedGame(g.url.split('/').pop())?.acc;
  const mine = acc(own ? own[white ? 'w' : 'b'] : g.accuracies?.[white ? 'white' : 'black']), theirs = acc(own ? own[white ? 'b' : 'w'] : g.accuracies?.[white ? 'black' : 'white']);
  const analyze = g.rules === 'chess' && g.pgn ? e => { e.preventDefault(); openReview({ pgn: g.pgn, url: g.url, me: white ? 'w' : 'b' }); } : null;
  const [kind, words] = outcome(me, opp), when = new Date(g.end_time * 1000);
  const cb = h('input', { type: 'checkbox' });
  cb.checked = isReviewed();
  const row = h('details', { class: 'g-row' + (cb.checked ? ' seen' : '') },
    h('summary', { class: 'g-line' },
      typeIcon(g.time_class),
      h('span', { class: 'g-side ' + (white ? 'w' : 'b'), role: 'img', 'aria-label': white ? 'You had White' : 'You had Black', title: white ? 'You had White' : 'You had Black' }),
      h('span', { class: 'g-opp' }, h('span', { class: 'g-name' }, h('b', null, opp.username), h('span', { class: 'muted g-r1' }, `(${opp.rating ?? '?'})`)), h('span', { class: 'g-open' }, h('span', { class: 'g-r2' }, `${opp.rating ?? '?'} · `), openingName(g))),
      h('span', { class: 'g-res ' + kind, role: 'img', 'aria-label': words, title: words }, { win: '+', draw: '=', loss: '−' }[kind]),
      h('span', { class: 'g-acc' + (mine ? '' : ' none'), title: mine ? `Your accuracy (${own ? 'this site' : SITES[g.site || 'chesscom']})` : 'Not analyzed yet' }, mine || '–'),
      h('time', { class: 'g-date', datetime: when.toISOString(), title: when.toLocaleString() }, when.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })),
      analyze ? h('button', { class: 'g-an', type: 'button', title: 'Analyze', 'aria-label': `Analyze the game against ${opp.username}`, onclick: analyze,
        html: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.4 15.4L20.5 20.5"/></svg>' }) : h('span'),
      h('span', { class: 'g-chev', 'aria-hidden': 'true' })),
    h('div', { class: 'g-more' },
      h('dl', { class: 'g-facts' }, [
        ['Opponent', opp.username, 1], ['Opening', openingName(g), 1], ['Result', words, 1],
        ['Your rating', me.rating ?? 'none'], ['Their rating', opp.rating ?? 'none'],
        ['Your accuracy', mine || 'Not analyzed yet'], ['Their accuracy', theirs || (mine ? '–' : 'Not analyzed yet')],
        ['Time', [g.time_class, clock(g.time_control)].filter(Boolean).join(', ')], ['Moves', moveCount(g.pgn)],
        ['Played', when.toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }), 1],
      ].filter(f => f[1]).map(([k, v, wide]) => h('div', { class: wide ? 'wide' : '' }, h('dt', null, k), h('dd', null, v)))),
      h('div', { class: 'row' },
        analyze ? h('button', { class: 'btn sm', onclick: analyze }, 'Analyze') : null,
        h('a', { class: 'btn sec sm', href: g.url, target: '_blank', rel: 'noopener' }, 'Open on ' + SITES[g.site || 'chesscom']),
        h('button', { class: 'btn sec sm', onclick: onLog }, 'Log a mistake'),
        h('label', { class: 'g-check' }, cb, 'Reviewed'))));
  cb.addEventListener('change', () => { setReviewed(cb.checked); row.classList.toggle('seen', cb.checked); });
  return row;
}

export async function render(main) {
  const wrap = h('div', { class: 'wrap' });
  main.append(wrap);
  const tv = tapeScene('Rewind, and learn from it');
  wrap.append(tv, h('div', { class: 'scene-p' },
    h('p', { class: 'muted', style: { margin: 0 } }, 'Name each mistake, log it, and let the log decide what you train next. The tapes under the television are your last ten games: green won, red lost, yellow drawn.'),
    h('p', { style: { margin: '8px 0 0' } }, h('a', { href: '#/book/analyse-your-games' }, 'Read the chapter: How to analyse your own games →'))));

  /* --- leaks --- */
  const leaksBox = h('div');
  const logBox = h('div');
  function drawLog() {
    const log = store.get('log', []);
    leaksBox.textContent = '';
    logBox.textContent = '';
    const counts = {};
    for (const e of log) counts[e.type] = (counts[e.type] || 0) + 1;
    const ranked = LEAKS.filter(l => counts[l.id]).sort((a, b) => counts[b.id] - counts[a.id]);
    const head = h('div', { class: 'row' }, h('h2', { style: { margin: 0 } }, 'Your leaks'), h('span', { class: 'spacer' }),
      h('button', { class: 'btn sm', onclick: () => logForm(null, drawLog) }, '+ Log a mistake'));
    leaksBox.append(head);
    if (!ranked.length) leaksBox.append(h('div', { class: 'card', style: { marginTop: '10px' } }, h('p', { class: 'muted', style: { margin: 0 } }, 'Nothing logged yet. After you review a game, log the two or three mistakes that decided it. After ten games this list shows what is actually costing you rating points — which is often not what you would guess.')));
    else {
      const max = counts[ranked[0].id];
      const card = h('div', { class: 'card', style: { marginTop: '10px' } });
      ranked.forEach((l, i) => {
        const row = h('div', { style: { marginBottom: '12px' } },
          h('div', { class: 'row' }, h('b', null, `${i + 1}. ${l.name}`), h('span', { class: 'spacer' }), h('span', { class: 'pill ' + (i === 0 ? 'r' : i < 3 ? 'o' : '') }, counts[l.id] + '×')),
          h('div', { class: 'bar', style: { margin: '5px 0' } }, h('i', { style: { width: (100 * counts[l.id] / max) + '%', background: i === 0 ? 'var(--red)' : i < 3 ? 'var(--orange)' : 'var(--good)' } })));
        if (i < 3) { const fix = h('div', { class: 'small' }, 'Train it: '); l.fix.forEach(([href, label], k) => { if (k) fix.append(' · '); fix.append(h('a', { href }, label)); }); row.append(fix); }
        card.append(row);
      });
      leaksBox.append(card);
    }
    if (log.length) {
      logBox.append(h('h2', null, `Log (${log.length})`));
      const t = h('table', { class: 't' }, h('tr', null, ['Date', 'Mistake', 'Phase', 'Note', ''].map(x => h('th', null, x))));
      log.slice().reverse().slice(0, 60).forEach(e => {
        const l = LEAKS.find(x => x.id === e.type);
        t.append(h('tr', null, h('td', { class: 'small', style: { whiteSpace: 'nowrap' } }, e.d), h('td', null, l?.name || e.type), h('td', { class: 'small' }, e.phase + (e.move ? ` · move ${e.move}` : '')),
          h('td', { class: 'small muted' }, e.note, e.url ? h('span', null, ' ', h('a', { href: e.url, target: '_blank', rel: 'noopener' }, 'game')) : null),
          h('td', null, h('button', { class: 'btn ghost sm', title: 'Delete', onclick: () => { store.set('log', store.get('log', []).filter(x => x !== e && !(x.d === e.d && x.note === e.note && x.type === e.type))); drawLog(); } }, '✕'))));
      });
      logBox.append(t);
    }
  }
  drawLog();
  wrap.append(leaksBox);

  /* --- recent games --- */
  const gamesBox = h('div');
  wrap.append(gamesBox, logBox);
  // the site and name typed here last, otherwise the first linked account
  const linked = accounts(), typed = store.get('user', '');
  const siteSel = h('select', { 'aria-label': 'Site', onchange: () => { const a = linked.find(x => x.site === siteSel.value); if (a) { userInput.value = a.user; load(); } } }, Object.entries(SITES).map(([k, v]) => h('option', { value: k }, v)));
  siteSel.value = typed ? store.get('userSite', 'chesscom') : linked[0]?.site || 'chesscom';
  const load = () => { store.set('userSite', siteSel.value); store.set('user', userInput.value.trim()); drawGames(); };
  const userInput = h('input', { type: 'text', value: typed || linked[0]?.user || '', 'aria-label': 'Username', placeholder: 'Username', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false' });
  const reviewed = () => store.get('reviewed', {});
  async function drawGames() {
    gamesBox.textContent = '';
    gamesBox.append(h('h2', { class: 'g-title' }, 'Recent games'),
      h('form', { class: 'g-user', onsubmit: e => { e.preventDefault(); load(); } }, siteSel, userInput, h('button', { class: 'btn sec sm' }, 'Load')));
    const card = h('div', { class: 'card', style: { marginTop: '10px' } }, h('span', { class: 'muted' }, `Loading from ${SITES[siteSel.value]}…`));
    gamesBox.append(card);
    const user = userInput.value.trim(), site = siteSel.value;
    if (!user) { card.replaceChildren(h('p', { style: { margin: 0 } }, h('a', { href: '#/profile' }, 'Link your chess.com or Lichess account'), ' or type a username above to see the latest games.')); return; }
    try {
      const { games, last } = await fetchGames(user, site);
      card.textContent = '';
      if (last('rapid') && user.toLowerCase() === linked[0]?.user && site === linked[0].site) store.set('rating.rapid', last('rapid'));
      const rated = ['rapid', 'blitz', 'bullet', 'daily'].filter(last);
      if (!games.length) { card.append(h('p', { class: 'muted' }, 'No recent games found.')); return; }
      card.classList.add('g-card');
      tv.tapes(games.slice(0, 10).map(g => { const w = g.white.username.toLowerCase() === user.toLowerCase(); return outcome(w ? g.white : g.black, w ? g.black : g.white)[0]; }));
      // opens or closes the details of every game at once; one game opens with a tap on its line
      const adv = h('button', { class: 'btn sec sm g-adv', 'aria-pressed': 'false', onclick: () => {
        const on = adv.getAttribute('aria-pressed') !== 'true';
        adv.setAttribute('aria-pressed', String(on));
        adv.textContent = on ? 'Hide advanced info' : 'Advanced info';
        card.querySelectorAll('.g-row').forEach(d => { d.open = on; });
      } }, 'Advanced info');
      card.append(h('div', { class: 'g-ratings' }, rated.map(k => h('span', null, typeIcon(k), h('b', null, last(k)))), adv));
      card.append(h('div', { class: 'g-line g-head', 'aria-hidden': 'true' }, h('span', { class: 'g-opp' }, 'Opponent'), h('span', { class: 'g-acc' }, 'Accuracy'), h('span', { class: 'g-date' }, 'Date'), h('span'), h('span')));
      for (const g of games) {
        card.append(gameRow(g, user, {
          isReviewed: () => !!reviewed()[g.url],
          setReviewed: on => { const r = reviewed(); if (on) r[g.url] = 1; else delete r[g.url]; store.set('reviewed', r); if (on) touchToday('review'); },
          onLog: () => logForm({ url: g.url, opening: openingName(g) }, drawLog),
        }));
      }
      card.append(h('p', { class: 'small dim g-foot' }, 'Tap the magnifying glass to analyze a game, or the game itself for its advanced info. Accuracy comes from the site the game was played on when it has one, otherwise from the analysis here.'));
    } catch (err) {
      card.textContent = '';
      card.append(h('p', { class: 'muted', style: { margin: 0 } }, `${SITES[site]} did not answer (the name may be wrong, or you may be offline). The mistake log works without it.`));
    }
  }
  drawGames();

  /* --- backup --- */
  wrap.append(h('h2', null, 'Backup'), h('div', { class: 'card row' },
    h('span', { class: 'muted small' }, store.get('acct.user', null) ? 'Your progress is saved to your account by itself. You can also keep a copy as a file.' : 'Your progress is saved in this browser only. Log in to save it to your account.'), h('span', { class: 'spacer' }),
    h('button', { class: 'btn sec sm', onclick: () => {
      const a = h('a', { href: URL.createObjectURL(new Blob([store.exportJSON()], { type: 'application/json' })), download: 'chessora-progress.json' });
      a.click();
    } }, 'Export progress'),
    h('button', { class: 'btn sec sm', onclick: () => {
      const inp = h('input', { type: 'file', accept: '.json,application/json' });
      inp.addEventListener('change', async () => { try { store.importJSON(await inp.files[0].text()); toast('Progress imported'); location.reload(); } catch { toast('That file could not be read'); } });
      inp.click();
    } }, 'Import')));
  return null;
}
