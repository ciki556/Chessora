// My Games: the recent games of the linked chess.com or Lichess account.
import { h, toast } from '../util.js';
import { store, touchToday } from '../store.js';
import { accounts } from '../accounts.js';
import * as lichess from '../lichess.js';
import { openReview, savedGame } from '../review/saved.js';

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
function gameRow(g, user, { isReviewed, setReviewed }) {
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
        h('label', { class: 'g-check' }, cb, 'Reviewed'))));
  cb.addEventListener('change', () => { setReviewed(cb.checked); row.classList.toggle('seen', cb.checked); });
  return row;
}

export async function render(main) {
  const wrap = h('div', { class: 'wrap' });
  main.append(wrap);
  wrap.append(h('div', { class: 'hero' }, h('h1', null, 'My Games'),
    h('p', { class: 'muted', style: { margin: 0, maxWidth: '720px' } }, 'Your latest games. Open one in the Game Review to see where it was decided, and tick it off when you have gone through it.'),
    h('p', { style: { margin: '10px 0 0' } }, h('a', { href: '#/book/analyse-your-games' }, 'Read the chapter: How to analyse your own games →'))));

  /* --- recent games --- */
  const gamesBox = h('div');
  wrap.append(gamesBox);
  // one account at a time: the one chosen here last, otherwise the first linked
  const linked = accounts();
  let acct = linked.find(a => a.site === store.get('userSite', null)) || linked[0];
  const reviewed = () => store.get('reviewed', {});
  async function drawGames() {
    gamesBox.textContent = '';
    gamesBox.append(h('h2', { class: 'g-title' }, 'Recent games'));
    if (!acct) { gamesBox.append(h('div', { class: 'card' }, h('a', { href: '#/profile' }, 'Link your chess.com or Lichess account'), ' to see your latest games.')); return; }
    if (linked.length > 1) gamesBox.append(h('div', { class: 'seg', role: 'group', 'aria-label': 'Site' }, linked.map(a =>
      h('button', { type: 'button', class: a === acct ? 'on' : '', 'aria-pressed': String(a === acct), onclick: () => { acct = a; store.set('userSite', a.site); drawGames(); } }, a.name))));
    const { user, site } = acct;
    const card = h('div', { class: 'card' }, h('span', { class: 'muted' }, `Loading from ${SITES[site]}…`));
    gamesBox.append(card);
    try {
      const { games, last } = await fetchGames(user, site);
      card.textContent = '';
      if (last('rapid') && site === linked[0].site) store.set('rating.rapid', last('rapid'));
      const rated = ['rapid', 'blitz', 'bullet', 'daily'].filter(last);
      if (!games.length) { card.append(h('p', { class: 'muted' }, 'No recent games found.')); return; }
      card.classList.add('g-card');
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
        }));
      }
      card.append(h('p', { class: 'small dim g-foot' }, 'Tap the magnifying glass to analyze a game, or the game itself for its advanced info. Accuracy comes from the site the game was played on when it has one, otherwise from the analysis here.'));
    } catch (err) {
      card.textContent = '';
      card.append(h('p', { class: 'muted', style: { margin: 0 } }, `${SITES[site]} did not answer. You may be offline; try again in a moment.`));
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
