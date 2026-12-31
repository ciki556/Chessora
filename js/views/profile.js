// Profile: the chess.com and Lichess accounts you link, and "what your own games say" computed from the chess.com
// games. With Supabase (js/config.js, supabase/README.md) the links belong to your site account; until accounts
// are switched on they are kept in this browser.
import { h } from '../util.js';
import { store } from '../store.js';
import * as lichess from '../lichess.js';
import { flame, streakInfo, days } from '../streak.js';
import { configured, currentUser, getProfile, updateProfile as updateRow, verifyChesscom, logOut, accountData, deleteAccount, clearBrowser } from '../auth.js';
import { sync, syncNow } from '../sync.js';
import { player, gameStats, STATS_V } from '../chesscom.js';
import { keepStats } from '../me.js';
import { saved } from '../review/saved.js';

const STALE_MS = 12 * 3600 * 1000;   // recompute the game facts after 12 hours

function fact(big, label, text, href, link) {
  return h('div', { class: 'card' }, h('div', { class: 'stat' }, big), h('div', { class: 'label', style: { margin: '6px 0' } }, label),
    h('div', { class: 'small muted' }, text), href ? h('div', { class: 'small', style: { marginTop: '8px' } }, h('a', { href }, link + ' →')) : null);
}

/** The "What your own games say" section for a stats object from chesscom.gameStats. */
export function gamesSaySection(st, { onRefresh } = {}) {
  const f = st.facts, c = st.counts;
  const sec = h('section', { class: 'home-sec' });
  const head = h('div', { class: 'row' }, h('h2', { style: { margin: 0 } }, 'What your own games say'), h('span', { class: 'spacer' }));
  if (onRefresh) head.append(h('button', { class: 'btn sec sm', onclick: onRefresh }, '↻ Refresh'));
  sec.append(head, h('p', { class: 'muted' }, `From ${st.user}'s ${c.rapid} rapid games on chess.com since ${new Date(st.from + '-15').toLocaleString('en-GB', { month: 'long', year: 'numeric' })} (${c.w} won, ${c.l} lost, ${c.d} drawn), read on ${st.asOf}.`));
  if (c.rapid < 10) {
    sec.append(h('p', { class: 'small' }, c.rapid ? 'That is too few rapid games to say much yet. Play some more and refresh.' : 'No rapid games found. These facts are built from rapid games (10 minutes or more).'));
    return sec;
  }
  const grid = h('div', { class: 'grid g4' });
  if (f.clockMedianLeft != null) grid.append(fact(f.clockMedianLeft + '%', 'of your clock unused', `In a typical rapid loss you were mated or resigned with about ${f.clockMedianLeft}% of your time still on the clock. ${f.lossesWithHalfClock} of ${f.lossesTimed} losses ended with more than half the time left. You have time to check your moves — use it.`, '#/book/time-management', 'Time in a 10-minute game'));
  grid.append(fact(`${f.lossesUnder25}/${f.losses}`, 'losses inside 25 moves', f.lossesUnder25 * 2 >= f.losses ? 'Most of your losses are over before an endgame is reached: they are decided by pieces dropped and threats missed in the opening and middlegame.' : 'Fewer than half of your losses are over inside 25 moves; more of them are decided later, in the middlegame and endgame.', '#/book/safety-check', 'The safety check'));
  grid.append(fact(String(f.blownLeads), 'won games lost', `In ${f.blownLeads} of your ${f.losses} rapid losses you had been at least a piece ahead at some point. Converting a lead is a skill of its own.`, '#/book/technique', 'Converting an advantage'));
  grid.append(fact(String(f.stalemates + f.insufficient), 'half-points given away', `${f.stalemates} stalemate${f.stalemates === 1 ? '' : 's'} and ${f.insufficient} draw${f.insufficient === 1 ? '' : 's'} by insufficient material; in ${f.drawsWhileAhead} draw${f.drawsWhileAhead === 1 ? '' : 's'} you finished a rook or more ahead. The basic mates need to be automatic.`, '#/endgames', 'Endgame Trainer'));
  sec.append(grid);
  return sec;
}

const CC = { name: 'chess.com', field: 'chesscom_username', player, ok: /^[A-Za-z0-9_-]{3,25}$/, url: /^(https?:\/\/)?(www\.)?chess\.com\/(member|stats)\//i, what: 'Shows your ratings and what your own games say.' };
const LI = { name: 'Lichess', field: 'lichess_username', player: lichess.player, ok: /^[A-Za-z0-9_-]{2,30}$/, url: /^(https?:\/\/)?(www\.)?lichess\.org\/@\//i, what: 'Shows your Lichess ratings and puzzle rating.' };

/** For visitors: linking works without an account, but only in this browser. */
function invite() {
  return h('div', { class: 'card auth-cta' },
    h('h2', { style: { marginTop: 0 } }, 'Keep it on every device'),
    h('p', { class: 'muted' }, 'You are not logged in, so your linked accounts and progress stay in this browser. With a free account they follow you to your phone and your computer.'),
    h('div', { class: 'row' }, h('a', { class: 'btn', href: '#/signup' }, 'Sign up'), h('a', { class: 'btn sec', href: '#/login' }, 'Log in')));
}

export async function render(main) {
  const wrap = h('div', { class: 'wrap' });
  main.append(wrap);
  let user = null, prof;
  if (configured()) {
    wrap.append(h('div', { class: 'loading' }, 'Loading your profile…'));
    try { user = await currentUser(); } catch { /* offline: show what is kept in this browser */ }
    wrap.textContent = '';
  }
  const local = !user;   // not logged in: the links are kept in this browser
  const updateProfile = async fields => {
    if (!local) return updateRow(fields);
    const next = { ...store.get('localProf', {}), ...fields };
    if ('chesscom_username' in fields) { next.stats = null; next.stats_at = null; }
    store.set('localProf', next);
    return next;
  };
  if (local) prof = store.get('localProf', {});
  else {
    try { prof = await getProfile(); } catch (e) { wrap.append(h('div', { class: 'card' }, h('p', null, e.message))); return; }
    if (!prof) { wrap.append(h('div', { class: 'card' }, h('p', null, 'Your profile row is missing. Run supabase/schema.sql in the Supabase SQL editor, then sign up again.'))); return; }
    // accounts linked in this browser before signing up move to the new profile
    const old = store.get('localProf', null);
    if (old && !prof.chesscom_username && !prof.lichess_username && (old.chesscom_username || old.lichess_username)) {
      try { prof = await updateProfile({ chesscom_username: old.chesscom_username || null, lichess_username: old.lichess_username || null }); store.set('localProf', null); } catch { /* they can be linked by hand */ }
    }
  }

  // ---------------------------------------------------------------- header
  const shown = () => prof.display_name || (user ? user.email.split('@')[0] : prof.chesscom_username || prof.lichess_username || 'Your profile');
  const nameEl = h('h1', { style: { margin: 0 } }, shown());
  const editName = h('button', { class: 'btn ghost sm', title: 'Change your name', 'aria-label': 'Change your name' }, '✎');
  editName.addEventListener('click', async () => {
    const v = prompt('Your name on this site', prof.display_name || '');
    if (v == null) return;
    prof = await updateProfile({ display_name: v.trim().slice(0, 40) || null });
    nameEl.textContent = shown();
  });
  const s = streakInfo();
  const out = user ? h('button', { class: 'btn sec sm' }, 'Log out') : null;
  out?.addEventListener('click', async () => { await logOut(); location.hash = '#/login'; });
  wrap.append(h('div', { class: 'prof-head' }, h('div', null, h('div', { class: 'row', style: { gap: '4px' } }, nameEl, editName),
    h('div', { class: 'small muted' }, user ? user.email : 'Saved in this browser')), h('span', { class: 'spacer' }), out),
  h('a', { class: 'prof-streak', href: '#/streak' }, flame(s.today, 'lg'), h('b', null, `${s.now} day streak`), h('span', null, `Best ${days(s.best)}`)));

  if (local && configured()) wrap.append(invite());
  const body = h('div');
  wrap.append(body);
  const draw = () => {
    nameEl.textContent = shown();
    store.set('linked', { chesscom: prof.chesscom_username || null, lichess: prof.lichess_username || null });   // read by js/finder.js
    const cc = h('div'), li = h('div'), statsBox = h('div');
    body.replaceChildren(h('div', { class: 'prof-links' }, cc, li), statsBox);
    prof.chesscom_username ? linked(cc, statsBox) : unlinked(cc, CC);
    prof.lichess_username ? linkedLichess(li) : unlinked(li, LI);
    if (user) progressCard(body);
    dataCard(body);
  };

  // ---------------------------------------------------------------- not linked yet
  function unlinked(el, site) {
    const input = h('input', { class: 'auth-in', placeholder: `${site.name} username`, 'aria-label': `${site.name} username`, autocomplete: 'off', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false' });
    const err = h('div', { class: 'auth-err', role: 'alert' });
    const btn = h('button', { class: 'btn', type: 'submit' }, 'Link');
    const form = h('form', { class: 'prof-form' }, input, btn);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      err.textContent = '';
      const u = input.value.trim().replace(site.url, '').replace(/^@/, '').replace(/[/?#].*$/, '');
      if (!site.ok.test(u)) { err.textContent = `That does not look like a ${site.name} username.`; return; }
      btn.disabled = true; btn.textContent = 'Checking…';
      try {
        const p = await site.player(u);
        prof = await updateProfile({ [site.field]: p.username });
        draw();
      } catch (e2) { err.textContent = e2.message; } finally { btn.disabled = false; btn.textContent = 'Link'; }
    });
    el.append(h('div', { class: 'card' }, h('h2', null, `Link ${site.name}`),
      h('p', { class: 'small muted' }, `${site.what} No ${site.name} password is needed. Link only an account that is yours.`), form, err));
  }

  // ---------------------------------------------------------------- linked
  async function linked(el, statsBox) {
    const card = h('div', { class: 'card prof-cc' }, h('div', { class: 'loading' }, 'Reading chess.com…'));
    el.append(card);
    let p;
    try { p = await player(prof.chesscom_username); } catch (e) { card.replaceChildren(h('p', null, e.message), changeBtn(CC)); return; }
    if (p.ratings.rapid) store.set('rating.rapid', p.ratings.rapid);   // the number on the home page
    const rt = (k, label) => h('div', { class: 'prof-r' }, h('small', null, label), h('b', null, p.ratings[k] ?? '—'), p.best[k] ? h('small', { class: 'muted' }, `best ${p.best[k]}`) : null);
    const badge = local ? null : prof.chesscom_verified ? h('span', { class: 'pill g' }, '✓ Verified') : h('span', { class: 'pill o' }, 'Not verified');
    card.replaceChildren(
      h('div', { class: 'prof-cc-top' },
        p.avatar ? h('img', { class: 'prof-av', src: p.avatar, alt: '' }) : h('div', { class: 'prof-av blank' }, p.username[0].toUpperCase()),
        h('div', null,
          h('div', { class: 'row', style: { gap: '8px' } }, p.title ? h('span', { class: 'pill r' }, p.title) : null, h('a', { class: 'prof-user', href: p.url, target: '_blank', rel: 'noopener' }, p.username), badge),
          h('div', { class: 'small muted' }, ['chess.com', p.joined ? 'since ' + new Date(p.joined * 1000).getFullYear() : null].filter(Boolean).join(' · '))),
        h('span', { class: 'spacer' }), changeBtn(CC)),
      h('div', { class: 'prof-rs' }, rt('rapid', 'Rapid'), rt('blitz', 'Blitz'), rt('bullet', 'Bullet'), rt('daily', 'Daily'),
        h('div', { class: 'prof-r' }, h('small', null, 'Puzzles'), h('b', null, p.puzzles ?? '—'), h('small', { class: 'muted' }, 'highest'))));
    if (!local && !prof.chesscom_verified) card.append(verifyBox());
    stats(statsBox);
  }

  async function linkedLichess(el) {
    const card = h('div', { class: 'card prof-cc' }, h('div', { class: 'loading' }, 'Reading Lichess…'));
    el.append(card);
    let p;
    try { p = await lichess.player(prof.lichess_username); } catch (e) { card.replaceChildren(h('p', null, e.message), changeBtn(LI)); return; }
    const rt = (k, label) => { const r = p.ratings[k]; return h('div', { class: 'prof-r' }, h('small', null, label), h('b', null, r ? r.rating + (r.prov ? '?' : '') : '—'), r ? h('small', { class: 'muted' }, `${r.games.toLocaleString('en-US')} ${k === 'puzzle' ? 'solved' : r.games === 1 ? 'game' : 'games'}`) : null); };
    card.replaceChildren(
      h('div', { class: 'prof-cc-top' }, h('div', { class: 'prof-av blank' }, p.username[0].toUpperCase()),
        h('div', null,
          h('div', { class: 'row', style: { gap: '8px' } }, p.title ? h('span', { class: 'pill r' }, p.title) : null, h('a', { class: 'prof-user', href: p.url, target: '_blank', rel: 'noopener' }, p.username)),
          h('div', { class: 'small muted' }, ['Lichess', p.joined ? 'since ' + new Date(p.joined).getFullYear() : null].filter(Boolean).join(' · '))),
        h('span', { class: 'spacer' }), changeBtn(LI)),
      h('div', { class: 'prof-rs' }, rt('rapid', 'Rapid'), rt('blitz', 'Blitz'), rt('bullet', 'Bullet'), rt('classical', 'Classical'), rt('puzzle', 'Puzzles')),
      p.games ? h('p', { class: 'small muted', style: { margin: '12px 0 0' } }, `${p.win.toLocaleString('en-US')} won, ${p.loss.toLocaleString('en-US')} lost, ${p.draw.toLocaleString('en-US')} drawn. Lichess ratings usually run higher than chess.com ratings, so do not compare them directly.`) : null);
  }

  function changeBtn(site) {
    const b = h('button', { class: 'btn ghost sm' }, 'Change');
    b.setAttribute('aria-label', `Change the linked ${site.name} account`);
    b.addEventListener('click', async () => {
      if (!confirm(`Unlink this ${site.name} account? You can link another one straight away.`)) return;
      prof = await updateProfile({ [site.field]: null });
      draw();
    });
    return b;
  }

  function verifyBox() {
    const err = h('div', { class: 'auth-err' });
    const btn = h('button', { class: 'btn sm' }, 'Verify now');
    btn.addEventListener('click', async () => {
      err.textContent = ''; btn.disabled = true; btn.textContent = 'Checking…';
      try { await verifyChesscom(); prof = await getProfile(); draw(); } catch (e) { err.textContent = e.message; btn.disabled = false; btn.textContent = 'Verify now'; }
    });
    const code = h('code', { class: 'prof-code' }, prof.verify_code || '—');
    const copy = h('button', { class: 'btn ghost sm' }, 'Copy');
    copy.addEventListener('click', () => { navigator.clipboard?.writeText(prof.verify_code || ''); copy.textContent = 'Copied'; });
    return h('div', { class: 'prof-verify' },
      h('b', null, 'Show that this account is yours'),
      h('ol', { class: 'small' },
        h('li', null, 'On chess.com open Settings → Profile.'),
        h('li', null, 'Put this code in the Location field and save: ', code, copy),
        h('li', null, 'Come back and press Verify. Afterwards you can remove the code again.')),
      h('div', { class: 'row' }, btn, h('span', { class: 'small muted' }, 'Verification is optional: your profile works without it, but only a verified account is reserved for you.')), err);
  }

  async function stats(el, force = false) {
    const fresh = prof.stats?.v === STATS_V && prof.stats.user === prof.chesscom_username.toLowerCase() && prof.stats_at && Date.now() - new Date(prof.stats_at).getTime() < STALE_MS;
    if (fresh && !force) { if (store.get('mystats', null)?.user !== prof.stats.user) keepStats(prof.stats); el.replaceChildren(gamesSaySection(prof.stats, { onRefresh: () => stats(el, true) })); return; }
    const bar = h('div', { class: 'bar' }, h('i', { style: { width: '0%' } }));
    const note = h('div', { class: 'small muted' }, 'Reading your games from chess.com…');
    el.replaceChildren(h('section', { class: 'home-sec' }, h('h2', { style: { marginTop: 0 } }, 'What your own games say'), note, bar));
    try {
      const st = await gameStats(prof.chesscom_username, { onProgress: (d, t) => { bar.firstChild.style.width = (t ? (100 * d) / t : 100) + '%'; note.textContent = `Reading your games from chess.com… month ${Math.min(d + 1, t)} of ${t}`; } });
      try { prof = await updateProfile({ stats: st, stats_at: new Date().toISOString() }); } catch { prof.stats = st; prof.stats_at = new Date().toISOString(); }
      keepStats(st);
      el.replaceChildren(gamesSaySection(st, { onRefresh: () => stats(el, true) }));
    } catch (e) {
      el.replaceChildren(h('section', { class: 'home-sec' }, h('h2', { style: { marginTop: 0 } }, 'What your own games say'), h('p', null, e.message), h('button', { class: 'btn sec sm', onclick: () => stats(el, true) }, 'Try again')));
    }
  }

  // ---------------------------------------------------------------- progress sync
  let off = () => {};
  function progressCard(el) {
    off();
    const info = h('span', { class: 'small muted', role: 'status' });
    const btn = h('button', { class: 'btn sec sm', onclick: syncNow }, 'Save now');
    const show = () => {
      btn.disabled = sync.state === 'saving';
      info.textContent = sync.state === 'saving' ? 'Saving…' : sync.state === 'error' ? sync.error : sync.at ? `Saved at ${new Date(sync.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.` : '';
    };
    window.addEventListener('chessora-sync', show);
    off = () => window.removeEventListener('chessora-sync', show);
    show();
    el.append(h('div', { class: 'card', style: { marginTop: '16px' } }, h('div', { class: 'label' }, 'Training progress'),
      h('p', { class: 'small muted' }, 'Saved to your account by itself, a few seconds after every change. Log in on another device and your progress is there too.'),
      h('div', { class: 'row' }, btn, info)));
  }

  // ---------------------------------------------------------------- download, clear, delete
  function dataCard(el) {
    const err = h('div', { class: 'auth-err', role: 'alert' });
    const button = (label, cls, fn) => { const x = h('button', { class: `btn ${cls} sm`, type: 'button' }, label); x.addEventListener('click', async () => { err.textContent = ''; x.disabled = true; try { await fn(); } catch (e) { err.textContent = e.message; } finally { x.disabled = false; } }); return x; };
    const leave = () => { clearBrowser(); location.hash = '#/'; location.reload(); };
    const download = button('Download my data', 'sec', async () => {
      const all = { ...(user ? await accountData() : {}), thisBrowser: JSON.parse(store.exportJSON()), reviews: saved() };
      const url = URL.createObjectURL(new Blob([JSON.stringify(all, null, 2)], { type: 'application/json' }));
      h('a', { href: url, download: 'chessora-my-data.json' }).click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    });
    const clear = button('Clear this browser', 'sec', async () => {
      if (!confirm(user ? 'Log out and remove everything Chessora keeps in this browser? What is saved to your account stays there. Game reviews are kept only here and will be lost.' : 'Remove everything Chessora keeps in this browser? Your progress is saved only here, so it will be lost.')) return;
      if (user) {
        if (!await syncNow() && !confirm('Your latest progress could not be saved to your account. Clear this browser anyway?')) return;
        await logOut();
      }
      leave();
    });
    const card = h('div', { class: 'card', style: { marginTop: '16px' } }, h('div', { class: 'label' }, 'Your data'),
      h('p', { class: 'small muted' }, 'What the site keeps and why is in the ', h('a', { href: '#/privacy' }, 'privacy policy'), '.'));
    if (!user) { card.append(h('div', { class: 'row' }, download, clear), err); el.append(card); return; }
    const pw = h('input', { class: 'auth-in', type: 'password', autocomplete: 'current-password', 'aria-label': 'Your password', placeholder: 'Your password' });
    const form = h('form', { class: 'prof-form', hidden: true, style: { marginTop: '12px' } }, pw, h('button', { class: 'btn', type: 'submit' }, 'Delete for good'));
    const warn = h('p', { class: 'small', hidden: true, style: { margin: '12px 0 0' } }, 'This deletes your login, profile and saved progress, and clears this browser. Other browsers you used keep their own copy until you clear them there. It cannot be undone. Enter your password to confirm.');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const go = form.querySelector('button');
      err.textContent = '';
      if (!pw.value) { err.textContent = 'Enter your password.'; return; }
      go.disabled = true; go.textContent = 'Deleting…';
      try { await deleteAccount(pw.value); leave(); } catch (e2) { err.textContent = e2.message; go.disabled = false; go.textContent = 'Delete for good'; }
    });
    const del = h('button', { class: 'btn ghost sm', type: 'button', onclick: () => { form.hidden = warn.hidden = !form.hidden; if (!form.hidden) pw.focus(); } }, 'Delete my account');
    card.append(h('div', { class: 'row' }, download, clear, del), warn, form, err);
    el.append(card);
  }

  draw();
  return () => off();
}
