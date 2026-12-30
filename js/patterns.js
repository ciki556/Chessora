// First moves of the openings in the Openings part ('*' = any move); same patterns as content/c80_lines.py.
export const OPENINGS = {
  ruy: ['e4 e5 Nf3 Nc6 Bb5'], italian: ['e4 e5 Nf3 Nc6 Bc4'], scotch: ['e4 e5 Nf3 Nc6 d4'], vienna: ['e4 e5 Nc3'], 'kings-gambit': ['e4 e5 f4'],
  'queens-gambit': ['d4 d5 c4'], london: ['d4 * Bf4', 'd4 * Nf3 * Bf4'], 'caro-kann': ['e4 c6'], scandinavian: ['e4 d5'],
  'four-knights': ['e4 e5 Nf3 Nc6 Nc3', 'e4 e5 Nc3 Nc6 Nf3', 'e4 e5 Nc3 Nf6 Nf3'], 'early-queen': ['e4 e5 Qh5', 'e4 e5 Qf3', 'e4 e5 Bc4 * Qh5', 'e4 e5 Bc4 * Qf3'], reti: ['Nf3'], pirc: ['e4 d6', 'e4 g6'], 'kings-indian': ['d4 Nf6 c4 g6', 'd4 Nf6 Nf3 g6', 'd4 Nf6 Bf4 g6', 'd4 g6'],
};
export function openingOf(sans) {
  let best = null;
  for (const [id, pats] of Object.entries(OPENINGS)) for (const p of pats) {
    const t = p.split(' ');
    if (sans.length >= t.length && t.every((x, i) => x === '*' || x === sans[i]) && (!best || t.length > best[0])) best = [t.length, id];
  }
  return best ? best[1] : null;
}

const fits = (sans, p) => { const t = p.split(' '); return sans.length >= t.length && t.every((x, i) => x === '*' || x === sans[i]); };
export const inOpening = (sans, id) => OPENINGS[id].some(p => fits(sans, p));

// Positions the reader has to answer: [colour, moves that lead to it]. Keys are the ids of the sparring games.
export const MEET = {
  'wayward-queen': ['b', 'e4 e5 Qh5'], italian: ['b', 'e4 e5 Nf3 Nc6 Bc4'], 'fried-liver': ['b', 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5'], 'four-knights': ['b', 'e4 e5 Nf3 Nc6 Nc3'],
  'ruy-lopez': ['b', 'e4 e5 Nf3 Nc6 Bb5'], 'kings-gambit': ['b', 'e4 e5 f4'], vienna: ['b', 'e4 e5 Nc3', 'e4 e5 Bc4'], london: ['b', 'd4 * Bf4', 'd4 * Nf3 * Bf4'], 'queens-gambit': ['b', 'd4 d5 c4'],
  philidor: ['w', 'e4 e5 Nf3 d6'], petrov: ['w', 'e4 e5 Nf3 Nf6'], scandinavian: ['w', 'e4 d5'], sicilian: ['w', 'e4 c5'], french: ['w', 'e4 e6'], pirc: ['w', 'e4 d6', 'e4 g6'],
};
/** The number of half-moves played when the position of `id` arises in this game, or 0. */
export function meets(sans, white, id) {
  const [side, ...pats] = MEET[id];
  const p = (side === 'w') === white && pats.find(x => fits(sans, x));
  return p ? p.split(' ').length : 0;
}
