// Light / dark mode, the dark colorway, the accent colour and the background or whole theme on top of them. index.html applies the saved values before the first paint.
const root = document.documentElement;
export const ACCENTS = [['orange', 'Burnt orange'], ['forest', 'Forest green'], ['burgundy', 'Burgundy'], ['walnut', 'Walnut'], ['navy', 'Navy'], ['teal', 'Teal']];
/** Dark colorways; their colours are in css/style.css. The first one is the default. */
export const DARKS = [['graphite', 'Graphite'], ['espresso', 'Espresso'], ['baize', 'Baize'], ['midnight', 'Midnight'], ['plum', 'Plum']];
/** Backgrounds (bg-: the bars stay black) and whole themes (th-): [id, name, mode]. Made by tools/build_looks.mjs (css/looks.css, img/looks/). */
export const BACKGROUNDS = [['bg-slate', 'Slate', 'dark'], ['bg-walnut', 'Walnut board', 'dark'], ['bg-baize', 'Green baize', 'dark'], ['bg-contours', 'Contours', 'dark'], ['bg-routes', 'Knight routes', 'dark'],
  ['bg-dusk', 'Board at dusk', 'dark'], ['bg-staunton', 'Scattered pieces', 'dark'], ['bg-mist', 'Mountain mist', 'dark'], ['bg-scoresheet', 'Scoresheet', 'light'], ['bg-marble', 'White marble', 'light']];
export const THEMES = [['th-club', 'Club room', 'dark'], ['th-blueprint', 'Blueprint', 'dark'], ['th-forest', 'Pine forest', 'dark'], ['th-sea', 'Deep sea', 'dark'], ['th-arcade', 'Arcade', 'dark'],
  ['th-hall', 'Tournament hall', 'light'], ['th-desert', 'Desert', 'light'], ['th-fjord', 'Fjord', 'light'], ['th-blossom', 'Blossom', 'light'], ['th-press', 'Newsprint', 'light']];
const save = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };
const load = k => { try { return localStorage.getItem(k); } catch { return null; } };
const tell = () => window.dispatchEvent(new Event('chessora-look'));

// Each mode remembers its own accent. In dark mode it is the colorway's own ('own') until another one is picked.
const chosen = { light: load('p1300.accent'), dark: load('p1300.accentDark') };
const known = (list, id) => list.some(a => a[0] === id);
export const theme = () => (root.dataset.theme === 'dark' ? 'dark' : 'light');
export const accent = () => (known(ACCENTS, chosen[theme()]) ? chosen[theme()] : theme() === 'dark' ? 'own' : 'orange');
// Each mode also remembers its own background or theme; '' is none.
const looks = { light: load('p1300.look.light'), dark: load('p1300.look.dark') };
export const look = () => { const id = looks[theme()]; return [...BACKGROUNDS, ...THEMES].some(l => l[0] === id && l[2] === theme()) ? id : ''; };
const keepLook = (mode, id) => { looks[mode] = id; save('p1300.look.' + mode, id); };
const apply = () => {
  root.dataset.accent = accent();
  if (look()) root.dataset.look = look(); else delete root.dataset.look;
  tell();
};
/** A background or theme belongs to one mode, which is turned on with it. '' takes it off. */
export function setLook(id) {
  const mode = [...BACKGROUNDS, ...THEMES].find(l => l[0] === id)?.[2] || theme();
  keepLook(mode, id);
  setTheme(mode);
}
export function setTheme(t) { root.dataset.theme = t; save('p1300.theme', t); apply(); }
export function setAccent(a) { chosen[theme()] = a; save(theme() === 'dark' ? 'p1300.accentDark' : 'p1300.accent', a); apply(); }
export const dark = () => (known(DARKS, root.dataset.dark) ? root.dataset.dark : DARKS[0][0]);
/** Picking a colorway shows it at once: dark mode on, with the accent that belongs to it and no background or theme over it. */
export function setDark(id) {
  root.dataset.dark = id; save('p1300.dark', id);
  chosen.dark = 'own'; save('p1300.accentDark', 'own');
  keepLook('dark', '');
  setTheme('dark');
}
