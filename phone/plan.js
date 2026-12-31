// The questions and the plan they make. No drawing here, so the app can use it as it is later.
export const QUESTIONS = [
  { id: 'name', ask: 'What should I call you?', react: () => 'Hi! I am your knight.' },
  { id: 'level', ask: 'How well do you know chess?', react: a => (a.name ? `Nice to meet you, ${a.name}.` : 'Nice to meet you.'), options: [
    ['new', 'I am just starting', 'Still learning how the pieces move'],
    ['rules', 'I know the rules', 'But I have not played much'],
    ['plays', 'I play now and then', 'Online or with friends'],
    ['club', 'I play a lot', 'Rated games or a club']] },
  { id: 'goal', ask: 'What bothers you most?', react: a => ({ new: 'Everyone starts there.', rules: 'Good, then we can start playing.', plays: 'Good. Then you know the feeling.', club: 'Then I will not go easy on you.' }[a.level] || 'Good to know.'), options: [
    ['blunders', 'I give pieces away', 'One careless move and it is over'],
    ['winning', 'I let won games slip', 'Ahead, and then somehow not'],
    ['openings', 'I am lost after a few moves', 'The other side always knows more'],
    ['ahead', 'I cannot see far ahead', 'Two moves and the picture is gone']] },
  { id: 'test', ask: 'What would you play?', react: () => 'We will fix that. First, show me something.' },
  { id: 'place', ask: 'Where do you play?', react: a => ({ found: 'That was a good one.', missed: 'No shame in that.' }[a.test] || 'No problem, we have time.'), options: [
    ['chesscom', 'chess.com', 'I can go through your games there'],
    ['lichess', 'Lichess', 'I can go through your games there'],
    ['board', 'On a real board', 'You can type your games in'],
    ['none', 'Nowhere yet', 'You can play against me']] },
  { id: 'days', ask: 'How many days a week?', react: a => (['chesscom', 'lichess'].includes(a.place) ? 'Then we can learn from your own games.' : 'That works too.'), options: [
    ['2', '2 days', 'A calm start'], ['3', '3 days', 'Enough to feel a difference'], ['5', '5 days', 'Weekends off'], ['7', 'Every day', 'Your streak will love it']] },
  { id: 'minutes', ask: 'And how long each time?', react: a => (a.name ? `Last one, ${a.name}.` : 'Last one.'), options: [
    ['10', '10 minutes', 'On the bus'], ['20', '20 minutes', 'With a coffee'], ['40', '40 minutes', 'A proper session']] },
];

// The board question: one for people who are new, one for people who play (3pcLd of the Lichess puzzle database, CC0).
export const TESTS = {
  easy: { fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', moves: ['d1d8'], hint: 'White checkmates in one move.', right: 'Checkmate! The king has nowhere to go.', wrong: 'The rook to the top row was checkmate.' },
  hard: { fen: '3r3k/ppp2Qpp/2n4N/8/3P2PK/3q4/PP5P/8 w - - 5 35', moves: ['f7g8', 'd8g8', 'h6f7'], hint: 'White checkmates in two moves.', right: 'Checkmate, by a knight! I like you already.', wrong: 'Queen to g8 first, then the knight gives checkmate.' },
};
export const testFor = a => TESTS[['plays', 'club'].includes(a.level) ? 'hard' : 'easy'];

const WORK = {
  warm: { name: 'Warm up', min: 2, icon: 'vision', text: 'Find the squares' },
  safety: { name: 'Blunder check', min: 5, icon: 'safety', text: 'Is this move safe?' },
  puzzles: { name: 'Puzzles', min: 8, icon: 'puzzles', text: 'At your level' },
  lesson: { name: 'Lesson', min: 8, icon: 'book', text: '' },
  endgame: { name: 'Endgame', min: 8, icon: 'endgames', text: 'Win it against perfect defence' },
  openings: { name: 'Openings', min: 8, icon: 'openings', text: 'One line, from memory' },
  calc: { name: 'Calculation', min: 8, icon: 'calc', text: 'See it before you play it' },
  review: { name: 'Your own game', min: 10, icon: 'gamereview', text: 'Find the move that decided it' },
  spar: { name: 'Sparring', min: 10, icon: 'spar', text: 'A game against the bot' },
};
const FOCUS = {
  blunders: ['safety', 'puzzles', 'lesson'],
  winning: ['endgame', 'puzzles', 'safety'],
  openings: ['openings', 'lesson', 'puzzles'],
  ahead: ['calc', 'puzzles', 'safety'],
};
const LESSON = { new: 'The board and the pieces', rules: { blunders: 'The safety check', winning: 'The basic checkmates', openings: 'What the first ten moves are for', ahead: 'Calculating a line' } };
const WHEN = { 2: [0, 3], 3: [0, 2, 4], 5: [0, 1, 2, 3, 4], 7: [0, 1, 2, 3, 4, 5, 6] };
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** { lesson, focus: [names], online, week: [null | { min, tasks }] } from the answers; a missing answer counts as the middle one. */
export function makePlan(a) {
  const level = a.level || 'plays', goal = a.goal || 'blunders', limit = Number(a.minutes || 20), on = WHEN[a.days || 3];
  const online = ['chesscom', 'lichess'].includes(a.place);
  const lesson = level === 'new' ? LESSON.new : LESSON.rules[goal];
  const order = level === 'new' ? ['lesson', ...FOCUS[goal].filter(x => x !== 'lesson')] : FOCUS[goal];
  const week = Array(7).fill(null);
  on.forEach((day, i) => {
    // every session starts with another part of the focus; every second one has a game, when there is time for it
    const turn = order.map((_, k) => order[(k + i) % order.length]);
    const line = i % 2 && limit > 10 ? [online ? 'review' : 'spar', ...turn] : [...turn, online ? 'review' : 'spar'];
    const tasks = []; let min = 0;
    for (const id of [...line, 'warm']) if (min + WORK[id].min <= limit) { tasks.push(id); min += WORK[id].min; }
    if (tasks.at(-1) === 'warm') tasks.unshift(tasks.pop());
    week[day] = { min, tasks: tasks.map(id => ({ ...WORK[id], text: id === 'lesson' ? lesson : WORK[id].text })) };
  });
  return { lesson, focus: order.slice(0, 2).map(id => WORK[id].name), online, week };
}
