// Profile: your account, the chess.com account linked to it, and "what your own games say" computed from
// that account's public games. Needs Supabase (js/config.js); see supabase/README.md.
import { h } from '../util.js';
import { store } from '../store.js';
import { configured, client, currentUser, getProfile, updateProfile, verifyChesscom, logOut, pushProgress, pullProgress, acceptProgress, lastSync } from '../auth.js';
import { player, gameStats } from '../chesscom.js';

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

function signedOut(wrap) {
  wrap.append(h('div', { class: 'card auth-cta' },
    h('h1', null, 'Your profile'),
    h('p', { class: 'muted' }, 'Create a free account to link your chess.com account. Your profile then shows what your own games say — how much clock you leave unused, how early your losses happen, the won games you let slip — and your training progress follows you to every device.'),
    h('div', { class: 'row' }, h('a', { class: 'btn', href: '#/signup' }, 'Sign up'), h('a', { class: 'btn sec', href: '#/login' }, 'Log in'))));
}

export async function render(main) {
  const wrap = h('div', { class: 'wrap' });
  main.append(wrap);
  if (!configured()) {
    wrap.append(h('div', { class: 'card' }, h('h1', null, 'Your profile'),
      h('p', { class: 'muted' }, 'Accounts are not set up yet: the Supabase URL and key still need to go into js/config.js (see supabase/README.md).')));
    return;
  }
  wrap.append(h('div', { class: 'loading' }, 'Loading your profile…'));
  await client();
  const user = await currentUser();
  wrap.textContent = '';
  if (!user) return signedOut(wrap);
  let prof;
  try { prof = await getProfile(); } catch (e) { wrap.append(h('div', { class: 'card' }, h('p', null, e.message))); return; }
  if (!prof) { wrap.append(h('div', { class: 'card' }, h('p', null, 'Your profile row is missing. Run supabase/schema.sql in the Supabase SQL editor, then sign up again.'))); return; }

  // ---------------------------------------------------------------- account header
  const nameEl = h('h1', { style: { margin: 0 } }, prof.display_name || user.email.split('@')[0]);
  const editName = h('button', { class: 'btn ghost sm', title: 'Change your name' }, '✎');
  editName.addEventListener('click', async () => {
    const v = prompt('Your name on this site', prof.display_name || '');
    if (v == null) return;
    prof = await updateProfile({ display_name: v.trim().slice(0, 40) || null });
    nameEl.textContent = prof.display_name || user.email.split('@')[0];
  });
  const out = h('button', { class: 'btn sec sm' }, 'Log out');
  out.addEventListener('click', async () => { await logOut(); location.hash = '#/login'; });
  wrap.append(h('div', { class: 'prof-head' }, h('div', null, h('div', { class: 'row', style: { gap: '4px' } }, nameEl, editName), h('div', { class: 'small muted' }, user.email)), h('span', { class: 'spacer' }), out));

  const body = h('div');
  wrap.append(body);
  const draw = () => { body.textContent = ''; prof.chesscom_username ? linked(body) : unlinked(body); progressCard(body); };

  // ---------------------------------------------------------------- not linked yet
  function unlinked(el) {
    const input = h('input', { class: 'auth-in', placeholder: 'chess.com username', autocomplete: 'off', spellcheck: false });
    const err = h('div', { class: 'auth-err' });
    const btn = h('button', { class: 'btn', type: 'submit' }, 'Link account');
    const form = h('form', { class: 'row', style: { alignItems: 'stretch' } }, input, btn);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      err.textContent = '';
      const u = input.value.trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?chess\.com\/member\//i, '');
      if (!/^[A-Za-z0-9_-]{3,25}$/.test(u)) { err.textContent = 'That does not look like a chess.com username.'; return; }
      btn.disabled = true; btn.textContent = 'Checking…';
      try {
        const p = await player(u);
        prof = await updateProfile({ chesscom_username: p.username });
        draw();
      } catch (e2) { err.textContent = e2.message; } finally { btn.disabled = false; btn.textContent = 'Link account'; }
    });
    el.append(h('div', { class: 'card' }, h('div', { class: 'label' }, 'Link your chess.com account'),
      h('p', { class: 'small muted' }, 'Your profile reads the public games of this account. Nothing is posted to chess.com and no chess.com password is needed.'),
      form, err));
    setTimeout(() => input.focus());
  }

  // ---------------------------------------------------------------- linked
  async function linked(el) {
    const card = h('div', { class: 'card prof-cc' }, h('div', { class: 'loading' }, 'Reading chess.com…'));
    el.append(card);
    const statsBox = h('div');
    el.append(statsBox);
    let p;
    try { p = await player(prof.chesscom_username); } catch (e) { card.replaceChildren(h('p', null, e.message), changeBtn()); return; }
    const rt = (k, label) => h('div', { class: 'prof-r' }, h('small', null, label), h('b', null, p.ratings[k] ?? '—'), p.best[k] ? h('small', { class: 'muted' }, `best ${p.best[k]}`) : null);
    const badge = prof.chesscom_verified ? h('span', { class: 'pill g' }, '✓ Verified') : h('span', { class: 'pill o' }, 'Not verified');
    card.replaceChildren(
      h('div', { class: 'prof-cc-top' },
        p.avatar ? h('img', { class: 'prof-av', src: p.avatar, alt: '' }) : h('div', { class: 'prof-av blank' }, p.username[0].toUpperCase()),
        h('div', null,
          h('div', { class: 'row', style: { gap: '8px' } }, p.title ? h('span', { class: 'pill r' }, p.title) : null, h('a', { class: 'prof-user', href: p.url, target: '_blank', rel: 'noopener' }, p.username), badge),
          h('div', { class: 'small muted' }, [p.name, p.country, p.joined ? 'on chess.com since ' + new Date(p.joined * 1000).getFullYear() : null].filter(Boolean).join(' · '))),
        h('span', { class: 'spacer' }), changeBtn()),
      h('div', { class: 'prof-rs' }, rt('rapid', 'Rapid'), rt('blitz', 'Blitz'), rt('bullet', 'Bullet'), rt('daily', 'Daily'),
        h('div', { class: 'prof-r' }, h('small', null, 'Puzzles'), h('b', null, p.puzzles ?? '—'), h('small', { class: 'muted' }, 'highest'))));
    if (!prof.chesscom_verified) card.append(verifyBox());
    stats(statsBox);
  }

  function changeBtn() {
    const b = h('button', { class: 'btn ghost sm' }, 'Change account');
    b.addEventListener('click', async () => {
      if (!confirm('Unlink this chess.com account? You can link another one straight away.')) return;
      prof = await updateProfile({ chesscom_username: null });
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
    const fresh = prof.stats && prof.stats.user === prof.chesscom_username.toLowerCase() && prof.stats_at && Date.now() - new Date(prof.stats_at).getTime() < STALE_MS;
    if (fresh && !force) { el.replaceChildren(gamesSaySection(prof.stats, { onRefresh: () => stats(el, true) })); return; }
    const bar = h('div', { class: 'bar' }, h('i', { style: { width: '0%' } }));
    const note = h('div', { class: 'small muted' }, 'Reading your games from chess.com…');
    el.replaceChildren(h('section', { class: 'home-sec' }, h('h2', { style: { marginTop: 0 } }, 'What your own games say'), note, bar));
    try {
      const st = await gameStats(prof.chesscom_username, { onProgress: (d, t) => { bar.firstChild.style.width = (t ? (100 * d) / t : 100) + '%'; note.textContent = `Reading your games from chess.com… month ${Math.min(d + 1, t)} of ${t}`; } });
      try { prof = await updateProfile({ stats: st, stats_at: new Date().toISOString() }); } catch { prof.stats = st; prof.stats_at = new Date().toISOString(); }
      el.replaceChildren(gamesSaySection(st, { onRefresh: () => stats(el, true) }));
    } catch (e) {
      el.replaceChildren(h('section', { class: 'home-sec' }, h('h2', { style: { marginTop: 0 } }, 'What your own games say'), h('p', null, e.message), h('button', { class: 'btn sec sm', onclick: () => stats(el, true) }, 'Try again')));
    }
  }

  // ---------------------------------------------------------------- progress sync
  function progressCard(el) {
    const info = h('span', { class: 'small muted' });
    const seen = lastSync(), pushed = seen?.user === user.id ? seen.at : null;
    info.textContent = pushed ? `In step with your account since ${new Date(pushed).toLocaleString()}.` : 'This browser is not in step with your account yet: save or load once.';
    const save = h('button', { class: 'btn sec sm' }, 'Save progress to my account');
    const load = h('button', { class: 'btn ghost sm' }, 'Load it on this device');
    save.addEventListener('click', async () => { save.disabled = true; try { if (await pushProgress() || (confirm('Your account already holds progress saved from another device. Replace it with the progress in this browser?') && await pushProgress({ force: true }))) info.textContent = 'Saved just now.'; } catch (e) { info.textContent = e.message; } save.disabled = false; });
    load.addEventListener('click', async () => {
      try {
        const r = await pullProgress();
        if (!r) { info.textContent = 'Nothing saved in your account yet.'; return; }
        if (!confirm(`Replace the progress in this browser with the copy saved on ${new Date(r.updated_at).toLocaleString()}?`)) return;
        const acct = store.get('acct', {});
        store.importJSON(JSON.stringify({ ...r.data, acct }));
        await acceptProgress(r);
        info.textContent = 'Loaded.';
      } catch (e) { info.textContent = e.message; }
    });
    el.append(h('div', { class: 'card', style: { marginTop: '16px' } }, h('div', { class: 'label' }, 'Training progress'),
      h('p', { class: 'small muted' }, 'Chapters read, puzzles, openings, endgames and Calculation Gym ratings are kept in this browser. Save them to your account to carry them to another device. After that, changes are saved automatically every few minutes while you are logged in.'),
      h('div', { class: 'row' }, save, load, info)));
  }

  draw();
}
