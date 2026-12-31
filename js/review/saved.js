// Games opened for review, kept in this browser under their own key (they are too big for the synced progress).
// { id, pgn, url, me, result, evs, acc: { w, b }, at }: evs are the engine's answers, null until the review is finished.
const KEY = 'p1300.reviews', KEEP = 20;
let list = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } })();

export const saved = () => list;
export const savedGame = id => list.find(r => r.id === id) || null;
export function saveGame(rec) {
  list = [rec, ...list.filter(r => r.id !== rec.id)].slice(0, KEEP);
  for (let n = list.length; n > 0; n = Math.floor(n / 2)) {   // storage full: keep the newest ones that fit
    try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, n))); return; } catch { /* try fewer */ }
  }
}
function hash(s) { let a = 5381; for (let i = 0; i < s.length; i++) a = (Math.imul(a, 33) + s.charCodeAt(i)) | 0; return 'p' + (a >>> 0).toString(36); }

/** Keep a game for the review page (#/review/<id>) and return its id. me: the reader's colour, 'w' | 'b' | null. result: when the PGN does not say. */
export function keepReview({ pgn, url = null, me = null, result = null }) {
  const id = url ? url.split('/').pop() : hash(pgn + me), old = savedGame(id);
  saveGame(old ? { ...old, me } : { id, pgn, url, me, result, evs: null, acc: null, at: Date.now() });
  return id;
}
export function openReview(game) { location.hash = '#/review/' + keepReview(game); }
