// Light / dark mode and accent colour. index.html applies the saved values before the first paint.
const root = document.documentElement;
export const ACCENTS = [['orange', 'Burnt orange'], ['forest', 'Forest green'], ['burgundy', 'Burgundy'], ['walnut', 'Walnut'], ['navy', 'Navy'], ['teal', 'Teal']];
const save = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };
const tell = () => window.dispatchEvent(new Event('chessora-look'));

export const theme = () => (root.dataset.theme === 'dark' ? 'dark' : 'light');
export function setTheme(t) { root.dataset.theme = t; save('p1300.theme', t); tell(); }
export const accent = () => (ACCENTS.some(a => a[0] === root.dataset.accent) ? root.dataset.accent : 'orange');
export function setAccent(a) { root.dataset.accent = a; save('p1300.accent', a); tell(); }
