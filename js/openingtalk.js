// What the knight says in the opening trainer: one idea per opening, and one or two short sentences per move.
// The sentences are put together from the checked facts in data/opening_lines.json (tools/annotate_openings.py).

/** The plan behind each opening, said once before the first move. */
export const IDEAS = {
  italian: 'The bishop goes to c4 and looks straight at f7, the weakest point in Black’s camp.',
  london: 'White builds the same solid set-up against almost everything: pawn to d4, bishop to f4, then e3.',
  'four-knights': 'Both sides bring out both knights first. Simple, sound chess.',
  'early-queen': 'White goes for a quick mate with the queen. Defend calmly and she becomes a target.',
  scandinavian: 'Black hits the e4 pawn on the very first move.',
  pirc: 'Black lets White have the centre, then attacks it with pieces and pawns.',
  vienna: 'The knight comes to c3 first, so the f-pawn stays free to advance.',
  reti: 'White starts with the knight and decides about the centre pawns later.',
  ruy: 'The bishop goes to b5 and bothers the knight that guards e5.',
  'kings-gambit': 'White offers the f-pawn to open lines and attack early.',
  scotch: 'White opens the centre at once with the pawn to d4.',
  'queens-gambit': 'White offers the c-pawn to pull Black’s d-pawn out of the centre.',
  'caro-kann': 'Black prepares d5 with the c-pawn, so the light-squared bishop is not shut in.',
  'kings-indian': 'Black castles quickly behind the bishop on g7, then hits back in the centre.',
};

/** Quiet moves the board facts say little about, in the knight's own words. Key: a line and the number of the half-move in it. */
const WHY = {
  'italian-pianissimo': { 6: 'It prepares d4 and gives the bishop a retreat on c2.', 9: 'It protects e5 and opens the way for the bishop.', 12: 'The rook backs up the e4 pawn.', 13: 'It makes room on a7 for the bishop.', 14: 'The bishop steps back before anything can chase it.', 15: 'The bishop is safe here and still looks down at f2.', 16: 'It keeps Black’s pieces out of g4.', 17: 'It keeps White’s pieces out of g5.', 19: 'The rook backs up the e5 pawn.' },
  'italian-piano': { 23: 'It holds the d5 square and gives the queen a way out.' },
  'italian-evans': { 12: 'Queen and bishop now aim at f7 together.', 15: 'The bishop steps back and eyes f2.' },
  'italian-two-knights': { 23: 'The queen backs up the bishop on the way to h2.' },
  'italian-fried-liver': { 17: 'It gives the pinned knight on d5 one more protector.', 21: 'The king steps out of the pin, so the knight on d5 can move again.' },
  'italian-d3': { 10: 'The rook backs up the e4 pawn.', 11: 'It protects e5 and opens the way for the bishop.', 12: 'It prepares d4 and gives the bishop a retreat on c2.', 19: 'It takes space on the queenside and opens the way for the queen.' },
  'italian-blackburne': { 12: 'It blocks the check, but it takes away the king’s last square.' },
  'traxler-kg1': { 12: 'The king steps out of the check.', 18: 'The king steps out of the check.' },
  'traxler-ke3': { 18: 'The king steps out of the check.' },
  'traxler-ke2': { 12: 'The king steps out of the check, but onto a bad square.', 18: 'The king steps out of the check.' },
  'traxler-kf1': { 10: 'The king steps aside and leaves the bishop alone.' },
  'traxler-bxf7': { 9: 'The king steps out of the check and attacks the bishop.', 11: 'The rook takes over the open f-file.', 13: 'It protects e5 and the bishop on c5.' },
  'london-e6': { 4: 'It supports d4 and opens the way for the other bishop.', 5: 'It supports d5 and opens the way for the bishop.', 8: 'It keeps the bishop, and lets Black do the trading.', 12: 'It makes the d4 pawn rock solid.', 15: 'The queen prepares the push to e5.' },
  'london-c5': { 4: 'It supports d4 and opens the way for the other bishop.', 6: 'It makes the d4 pawn rock solid.', 18: 'It keeps the pawn from going on to b4.' },
  'london-kid': { 3: 'It makes a home for the bishop on g7.', 4: 'It supports d4 and opens the way for the other bishop.', 10: 'It gives the bishop on f4 a place to hide on h2.', 12: 'It makes the d4 pawn rock solid.' },
  'london-bf5': { 4: 'It supports d4 and opens the way for the other bishop.', 5: 'It supports d5 and opens the way for the other bishop.' },
  'london-jobava': { 5: 'It supports d5 and opens the way for the bishop.', 8: 'It supports d4 and opens the way for the bishop.', 12: 'It keeps Black’s pieces out of b4.' },
  'fk-spanish': { 10: 'It protects e4 and opens the way for the bishop.', 15: 'It frees d8 for a knight that wants to go round to e6 and chase the bishop.' },
  'fk-glek': { 6: 'It makes a home for the bishop on g2.' },
  'eq-qh5-g6': { 11: 'It protects e5 and opens the way for the bishop.', 12: 'It protects e4 and opens the way for the bishop.' },
  'eq-qh5-qe7': { 9: 'The knight takes a strong square in the centre and looks at c2.', 10: 'It protects e4 and opens the way for the bishop.', 11: 'It prepares d5 and keeps knights out of b5.' },
  'eq-punish': { 8: 'White wants to push the pawn on and chase the knight, but d4 is left alone.' },
  'eq-qf3': { 9: 'It prepares d5.' },
  'scandi-qa5': { 11: 'It gives a solid shape and opens the way for the bishop.', 13: 'It gives the queen a way back and holds d5.' },
  'scandi-qd6': { 9: 'It keeps the knight out of b5, where it would hit the queen.', 10: 'It prepares the bishops: one goes to g2, the other to f4.' },
  'scandi-qd8': { 15: 'It gives a solid shape and opens the way for the bishop.' },
  'scandi-modern': { 9: 'It supports the knight on d5 and opens the way for the bishop.' },
  'scandi-nc3': { 6: 'The knight frees the way for the bishop on f1.', 13: 'It covers the queenside and prepares to castle that way.', 14: 'It supports e4 and opens the way for the bishop.', 15: 'It supports the strong pawn on d4.' },
  'pirc-classical': { 5: 'It makes a home for the bishop on g7.', 11: 'It holds d5 and prepares b5.', 12: 'It stops Black from playing b5.' },
  'pirc-austrian': { 6: 'White builds a big centre and wants to push on to e5.' },
  'pirc-150': { 9: 'It prepares b5 and holds d5.', 10: 'It makes e4 solid and keeps the knight out of g4.', 11: 'It takes space on the queenside and wants to go on to b4.', 12: 'It starts an attack on the kingside.' },
  modern: { 1: 'It makes a home for the bishop on g7.', 5: 'It holds e5 and opens the way for the other bishop.', 7: 'It prepares b5.', 10: 'White takes even more space in the centre.', 11: 'It takes space on the queenside.' },
  'pirc-lion': { 12: 'The rook backs up the e4 pawn.', 13: 'It holds d5 and gives the queen a way out.', 14: 'It takes space and holds back Black’s b-pawn.' },
  'vienna-frankenstein': { 19: 'It makes room for the bishop on b7, aiming at the knight in the corner.' },
  'vienna-bc4-quiet': { 6: 'It protects e4 and opens the way for the bishop.' },
  'vienna-max-lange': { 13: 'It protects e5 and opens the way for the bishop.', 14: 'It keeps Black’s pieces out of g4.' },
  'vienna-mieses': { 4: 'It makes a home for the bishop on g2.' },
  'reti-kia': { 2: 'It makes a home for the bishop on g2.', 5: 'It makes the d5 pawn solid.' },
  'reti-c4': { 4: 'It makes a home for the bishop on g2.' },
  'reti-nc6': { 11: 'It supports the queen and opens the way for the bishop.' },
  'ruy-closed': { 13: 'It protects e5 and opens the way for the bishop.', 14: 'It prepares d4 and gives the bishop a home on c2.', 16: 'It stops a bishop pin from g4 before White plays d4.', 18: 'The bishop avoids being traded for the knight.', 19: 'It takes space and fights for d4.' },
  'ruy-open': { 16: 'It gives the bishop a retreat on c2 and holds d4.' },
  'ruy-berlin': { 17: 'The king steps off the open d-file.' },
  'ruy-steinitz': { 5: 'It protects e5 and opens the way for the bishop.', 12: 'The rook backs up the e4 pawn.', 16: 'The bishop steps back and keeps the e-file clear for the rook.', 17: 'The rook takes its place on the e-file.' },
  'ruy-schliemann': { 14: 'The bishop moves to the open diagonal and stops Black from castling.' },
  'ruy-noahs-ark': { 7: 'It protects e5 and opens the way for the bishop.' },
  'kg-kieseritzky': { 5: 'It protects the extra pawn on f4.' },
  'kg-fischer': { 13: 'It keeps White’s knight out of d5.' },
  'kg-modern': { 13: 'The knight takes a strong square in the centre and protects f4.' },
  'kg-bishops': { 7: 'It prepares d5.', 8: 'The bishop steps back before Black’s pawn comes to d5.' },
  'kg-falkbeer': { 12: 'The bishop gets protected and keeps its diagonal.' },
  'kg-classical': { 6: 'It prepares d4.' },
  'scotch-mieses': { 16: 'It protects c4.', 17: 'It makes a home for the bishop on g7.', 18: 'It gives the e5 pawn strong support.' },
  'scotch-nxd4': { 15: 'It keeps White’s knight out of d5.' },
  'qgd-orthodox': { 3: 'It supports d5 and opens the way for the bishop.', 8: 'It supports d4 and opens the way for the bishop.', 12: 'The rook takes its place on the c-file, which will open later.', 13: 'It makes the d5 pawn rock solid.' },
  'qgd-exchange': { 9: 'It makes the d5 pawn rock solid.', 10: 'It supports d4 and opens the way for the bishop.', 17: 'The rook takes the half-open e-file.', 19: 'The knight protects h7 and opens the way for the bishop.', 20: 'It prepares to push the b-pawn.' },
  qga: { 7: 'It opens the way for the bishop and prepares c5.', 9: 'It hits White’s centre at d4.', 11: 'It prepares b5, which gains time on the bishop.', 12: 'The queen makes room for the rook on d1.', 16: 'The rook backs up the d-pawn, facing Black’s queen.' },
  slav: { 3: 'It supports d5 and keeps the c8 bishop free.', 8: 'It stops Black from protecting c4 with b5.', 11: 'It opens the way for the other bishop.', 16: 'The queen supports the push to e4.' },
  albin: { 8: 'It makes a home for the bishop on g2.' },
  'ck-advance': { 7: 'It locks the centre with the good bishop already outside.' },
  'ck-classical': { 9: 'The bishop steps back and keeps its diagonal.', 10: 'It wants to push on and trap the bishop.', 11: 'It gives the bishop a way out on h7.', 19: 'It gives a solid shape and opens the way for the bishop.' },
  'ck-karpov': { 12: 'It makes d4 solid.' },
  'ck-exchange': { 15: 'It supports d5 and opens the way for the bishop.', 17: 'The bishop is on its way to g6, to trade White’s good bishop.' },
  'ck-panov': { 9: 'It supports d5 and opens the way for the bishop.' },
  'ck-two-knights': { 10: 'It protects e4 and opens the way for the bishop.', 14: 'It makes a home for the bishop on g2.' },
  'ck-fantasy': { 5: 'It supports d5 and opens the way for the bishop.', 11: 'The bishop can now go to a6 and offer a trade.' },
  'kid-classical': { 3: 'It makes a home for the bishop on g7.', 16: 'The knight heads for d3, to support c5.', 17: 'The knight clears the way for the f-pawn.' },
  'kid-samisch': { 8: 'It makes e4 rock solid and prepares the bishop on e3.', 13: 'It attacks the front of White’s pawn chain.', 17: 'It prepares b5.' },
  'kid-four-pawns': { 8: 'White builds the biggest centre there is.', 13: 'It attacks the front of White’s pawn chain.' },
  'kid-averbakh': { 13: 'It attacks the front of White’s pawn chain.' },
  'kid-fianchetto': { 6: 'It makes a home for the bishop on g2.' },
};
let quiet = null;
/** The hand-written line for this position, wherever it comes up. */
function byHand(p, data) {
  if (!quiet) { quiet = new Map(); for (const [id, w] of Object.entries(WHY)) for (const [i, t] of Object.entries(w)) quiet.set(data.lines[id].main[i].fen, t); }
  return quiet.get(p.fen);
}

const cap = s => s[0].toUpperCase() + s.slice(1);
const and = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1));

/** What a move does, the most important thing first. */
function reasons(p, prev) {
  const out = [], f = p.facts, get = re => { for (const x of f) { const m = x.match(re); if (m) return m; } return null; };
  const add = (rank, text) => out.push([rank, text]);
  let m;
  if (get(/^Checkmate/)) return ['it is checkmate'];
  if (get(/^Castles/)) return ['the king gets safe and the rook joins the game'];
  if (prev?.san.endsWith('+')) add(1.5, 'it answers the check');
  if (get(/^Double check/)) add(1, 'it is double check, so the king has to move');
  else if (get(/^Gives check/)) add(1, 'it gives check');
  if ((m = get(/^Recaptures on (\w\d)/))) add(2, 'it takes back on ' + m[1]);
  if ((m = get(/^Takes the (\w+) on (\w\d)/))) add(2, `it takes the ${m[1]} on ${m[2]}`);
  if ((m = get(/^Meets the threat of (.+)\.$/))) add(3, `it answers the threat of ${m[1]}`);
  if ((m = get(/^Pins (.+)\.$/))) add(3.5, 'it pins ' + m[1]);
  else if ((m = get(/^Attacks (.+)\.$/))) add(4, 'it attacks ' + m[1].replace(/ \((undefended|with a less valuable piece)\)/g, ''));
  if ((m = get(/^Adds an attacker on (.+?): attacked (\d) times, defended (\d)/))) add(4.5, `it attacks ${m[1]} once more`);
  if ((m = get(/^Defends (.+)\.$/))) add(5, 'it protects ' + m[1]);
  if ((m = get(/^(?:Pawn to \w\d — a central square)/))) add(6, 'it takes space in the centre');
  if ((m = get(/^Develops the (\w+)/))) add(6, `it brings the ${m[1]} into the game`);
  if ((m = get(/^Clears the way to castle (\w+)/))) add(7, 'it gets you ready to castle');
  if ((m = get(/^Adds control of (.+)\.$/))) add(8, 'it watches ' + m[1]);
  const lines = f.map(x => x.match(/^Opens a line for the (\w+)/)?.[1]).filter(Boolean);
  if (lines.length) add(9, 'it opens the way for the ' + and([...new Set(lines)]));
  if ((m = get(/^Brings the queen out/))) add(10, 'the queen comes into play');
  return out.sort((a, b) => a[0] - b[0]).map(x => x[1]);
}
/** One short sentence on why the move is played. prev: the move before it. */
export function why(p, data, prev) {
  const hand = byHand(p, data);
  if (hand) return hand;
  const list = reasons(p, prev).slice(0, 2);
  if (!list.length) return p.quiet || '';
  if (list.length > 1 && list.every(x => x.startsWith('it '))) list[1] = list[1].slice(3);
  return cap(and(list)) + '.';
}
