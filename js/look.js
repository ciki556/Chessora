// Light / dark mode, the dark colorway and the accent colour. index.html applies the saved values before the first paint.
const root = document.documentElement;
export const ACCENTS = [['orange', 'Burnt orange'], ['forest', 'Forest green'], ['burgundy', 'Burgundy'], ['walnut', 'Walnut'], ['navy', 'Navy'], ['teal', 'Teal']];
/** Dark colorways; their colours are in css/style.css. The first one is the default. */
export const DARKS = [['espresso', 'Espresso'], ['graphite', 'Graphite'], ['baize', 'Baize'], ['midnight', 'Midnight'], ['plum', 'Plum']];
const save = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };
const load = k => { try { return localStorage.getItem(k); } catch { return null; } };
const tell = () => window.dispatchEvent(new Event('chessora-look'));

// Each mode remembers its own accent. In dark mode it is the colorway's own ('own') until another one is picked.
const chosen = { light: load('p1300.accent'), dark: load('p1300.accentDark') };
const known = (list, id) => list.some(a => a[0] === id);
export const theme = () => (root.dataset.theme === 'dark' ? 'dark' : 'light');
export const accent = () => (known(ACCENTS, chosen[theme()]) ? chosen[theme()] : theme() === 'dark' ? 'own' : 'orange');
const apply = () => { root.dataset.accent = accent(); tell(); };
export function setTheme(t) { root.dataset.theme = t; save('p1300.theme', t); apply(); }
export function setAccent(a) { chosen[theme()] = a; save(theme() === 'dark' ? 'p1300.accentDark' : 'p1300.accent', a); apply(); }
export const dark = () => (known(DARKS, root.dataset.dark) ? root.dataset.dark : DARKS[0][0]);
/** Picking a colorway shows it at once: dark mode on, with the accent that belongs to it. */
export function setDark(id) {
  root.dataset.dark = id; save('p1300.dark', id);
  chosen.dark = 'own'; save('p1300.accentDark', 'own');
  setTheme('dark');
}
