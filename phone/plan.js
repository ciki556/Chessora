// The questions and what the training starts with. No drawing here, so the app can use it as it is later.
export const QUESTIONS = [
  { id: 'name', ask: 'What should I call you?', react: () => 'Hi! I am your knight.' },
  { id: 'level', ask: 'How well do you know chess?', react: a => (a.name ? `Nice to meet you, ${a.name}.` : 'Nice to meet you.'), options: [
    ['new', 'I am just starting', 'Still learning how the pieces move', 'P'],
    ['rules', 'I know the rules', 'But I have not played much', 'B'],
    ['plays', 'I play now and then', 'Online or with friends', 'R'],
    ['club', 'I play a lot', 'Rated games or a club', 'Q']] },
  { id: 'goal', ask: 'What bothers you most?', many: true, react: a => ({ new: 'Everyone starts there.', rules: 'Good, then we can start playing.', plays: 'Good. Then you know the feeling.', club: 'Then I will not go easy on you.' }[a.level] || 'Good to know.'), options: [
    ['blunders', 'I give pieces away', 'One careless move and it is over'],
    ['winning', 'I let won games slip', 'Ahead, and then somehow not'],
    ['openings', 'I am lost after a few moves', 'The other side always knows more'],
    ['ahead', 'I cannot see far ahead', 'Two moves and the picture is gone']] },
  { id: 'test', ask: 'What would you play?', react: () => 'We will fix that. First, show me something.' },
  { id: 'place', ask: 'Where do you play?', many: true, react: a => ({ found: 'That was a good one.', missed: 'No shame in that.' }[a.test] || 'No problem.'), options: [
    ['chesscom', 'chess.com', 'I can go through your games there'],
    ['lichess', 'Lichess', 'I can go through your games there'],
    ['board', 'On a real board', 'You can bring those games too'],
    ['none', 'Nowhere yet', 'You can play against me']] },
  { id: 'rating', ask: 'What rating do you want?', slider: { min: 500, max: 2500, step: 100 }, react: a => ((a.place || []).some(p => SITES[p]) ? 'Then we can learn from your own games. Last question!' : 'That works too. Last question!') },
];

/** Where the slider starts: a goal a little above the level. */
export const firstGoal = a => ({ new: 800, rules: 1000, plays: 1400, club: 1800 }[a.level] || 1400);
/** The figure that goes with a rating. */
export const figureFor = r => (r < 900 ? 'P' : r < 1300 ? 'B' : r < 1700 ? 'R' : r < 2100 ? 'Q' : 'K');

// The board question: one for people who are new, one for people who play (3pcLd of the Lichess puzzle database, CC0).
export const TESTS = {
  easy: { fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', moves: ['d1d8'], hint: 'White checkmates in one move.', right: 'Checkmate! The king has nowhere to go.', wrong: 'The rook to the top row was checkmate.' },
  hard: { fen: '3r3k/ppp2Qpp/2n4N/8/3P2PK/3q4/PP5P/8 w - - 5 35', moves: ['f7g8', 'd8g8', 'h6f7'], hint: 'White checkmates in two moves.', right: 'Checkmate, by a knight! I like you already.', wrong: 'Queen to g8 first, then the knight gives checkmate.' },
};
export const testFor = a => TESTS[['plays', 'club'].includes(a.level) ? 'hard' : 'easy'];

const WORK = {
  safety: { name: 'Blunder check', icon: 'safety', text: 'Is this move safe? You decide, again and again.' },
  puzzles: { name: 'Puzzles', icon: 'puzzles', text: 'One at a time, always at your level.' },
  lesson: { name: 'Lessons', icon: 'book', text: '' },
  endgame: { name: 'Endgames', icon: 'endgames', text: 'Win them against perfect defence.' },
  openings: { name: 'Openings', icon: 'openings', text: 'One line at a time, and why each move.' },
  calc: { name: 'Calculation', icon: 'calc', text: 'See it before you play it.' },
  review: { name: 'Your own games', icon: 'gamereview', text: '' },
  spar: { name: 'Sparring', icon: 'spar', text: 'Play the bot, at your strength.' },
};
const FOCUS = {
  blunders: ['safety', 'puzzles', 'lesson'],
  winning: ['endgame', 'puzzles', 'lesson'],
  openings: ['openings', 'lesson', 'puzzles'],
  ahead: ['calc', 'puzzles', 'lesson'],
};
const LESSON = { blunders: 'The safety check', winning: 'The basic checkmates', openings: 'What the first ten moves are for', ahead: 'Calculating a line' };
// read by a question's react(), which runs later
const SITES = { chesscom: 'chess.com', lichess: 'Lichess' };

/** { focus: [names], lesson, sites, steps: [{ name, icon, text }] } from the answers, the first step first. A missing answer counts as the middle one. */
export function makePlan(a) {
  const goals = a.goal?.length ? a.goal : ['blunders'], goal = goals[0], isNew = a.level === 'new', places = a.place || [];
  const lesson = isNew ? 'The board and the pieces' : LESSON[goal], sites = places.filter(p => SITES[p]).map(p => SITES[p]).join(' and ');
  // the main exercise for each thing that bothers you, then what goes with them; with three or more there is enough without the puzzles
  const main = goals.map(g => FOCUS[g][0]), more = FOCUS[goal].slice(1).filter(x => goals.length < 3 || x !== 'puzzles');
  const order = isNew ? ['lesson', ...main, ...more.filter(x => x !== 'lesson')] : [...main, ...more];
  order.push(sites || places.includes('board') ? 'review' : 'spar');
  const text = { lesson: `First one: ${lesson}.`, review: sites ? `From ${sites}: find the move that decided it.` : 'Find the move that decided it.' };
  return { focus: main.map(id => WORK[id].name), lesson, sites, steps: order.map(id => ({ ...WORK[id], text: text[id] || WORK[id].text })) };
}
