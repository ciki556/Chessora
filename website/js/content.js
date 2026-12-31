// The words and pictures of the page that repeat. Screens come from tools/capture.mjs.
export const APP_URL = '../';   // where "Open the app" goes

export const REEL = [
  { screen: 'home', name: 'Today', line: 'Your rating, your streak and the one thing to do next.', alt: 'Home: rating 1084, a 12 day streak and the next exercise' },
  { screen: 'puzzle', name: 'Puzzles', line: '29 themes at your level. Blind mode freezes the board so you calculate in your head.', alt: 'A mate in two on the board' },
  { screen: 'solve', name: 'Your blunders', line: 'The move you played, what it cost, and what Stockfish would have done.', alt: 'A blunder from the player’s own game with its solution' },
  { screen: 'opening', name: 'Openings', line: '87 lines in 14 openings. Every move explained, then drilled from memory.', alt: 'The Giuoco Piano, move by move' },
  { screen: 'endgame', name: 'Endgames', line: '26 positions against perfect defence. A slip is caught on the spot.', alt: 'The Lucena position in the endgame trainer' },
  { screen: 'streak', name: 'Streak', line: 'One finished exercise lights the day.', alt: 'A 12 day streak on the calendar' },
];

export const RETURNS = [1, 3, 7, 21, 60];

export const TASKS = [
  ['bB', 'Warm up', 'Two board-vision sprints', '2 min'],
  ['wP', 'Blunder check', 'Safe or blunder? Ten rounds', '5 min'],
  ['bN', 'Calculate', 'See the full line before you move', '10 min'],
  ['wK', 'Endgame', 'One or two against perfect defence', '10 min'],
  ['bR', 'Read', 'The next chapter of the book', '10 min'],
  ['wQ', 'Play and review', 'A 10-minute game, then find the mistakes that decided it', '1 game'],
];

export const TRIO = [
  ['opening', '14 openings, 87 lines', 'Each move says what it does. Play the line from memory as White or Black, and it returns for review.', 'The opening trainer'],
  ['endgame', '26 endgames to play out', 'Basic mates, pawn endings, Lucena and Philidor, played out against a defender that never slips.', 'The endgame trainer'],
  ['chapter', 'A 46-chapter book', 'Capablanca and Edward Lasker quoted word for word, with the tactics checked by Stockfish.', 'A chapter of the book'],
];

export const REST = [
  ['bP', 'Blunder Check', 'Loose pieces, checks and captures: the habits that stop you giving things away.'],
  ['bK', 'Calculation Gym', 'Five skills, each with its own rating, and a 25-minute session.'],
  ['wN', 'Sparring', 'A bot at six strengths that steers into the opening you want to practise.'],
  ['wB', 'Board Vision', 'Quick sprints until every square has a colour and a place in your head.'],
];
