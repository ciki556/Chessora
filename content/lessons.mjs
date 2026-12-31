// The live lessons: what the knight says and asks on the board, one script per chapter of the book.
// The talk is written for this site and follows the chapter of the same name; positions come from the chapter's own diagrams.
// tools/build_lessons.mjs checks every move and writes data/lessons.json.
//
// A position (`at`) is: a number (diagram n of the chapter), [n, k] (line n after k half-moves), 'moves e4 e5 …' or a FEN.
// Left out, the board stays as it is.

/** The knight talks. o: { at, arrows: ['g:e2e4'], marks: { d4: 'good' }, face, side } */
const S = (t, o = {}) => ({ k: 'say', t, ...o });
/** The knight plays moves on the board. c: { half-move: comment }. moves: SAN, or left out for the moves of line n. */
const D = (t, at, c = {}, o = {}) => ({ k: 'demo', t, at, c, ...o });
/** Your move(s). moves: SAN with the replies in between, or left out for the solution of exercise n. alt: other first moves that are right. */
const M = (t, at, ok, hint, o = {}) => ({ k: 'move', t, at, ok, hint, ...o });
/** Tap the squares. sq: 'd4 e5' or 'reach d4' (everywhere that piece can go). */
const T = (t, at, sq, ok, hint, o = {}) => ({ k: 'tap', t, at, sq, ok, hint, ...o });
/** A question. The right answer comes first; the page shuffles them. */
const Q = (t, a, ok, o = {}) => ({ k: 'quiz', t, a, ok, ...o });

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/** An opening: the idea, the moves explained, then you play them from memory. */
const O = ({ side = 'white', idea, line, c, then, quiz }) => [
  S(idea, { at: START, side, face: 'happy' }),
  D('Watch the moves first. I will stop where it matters.', START, c, { moves: line, side }),
  { k: 'move', line: true, t: `Your turn. You are ${side === 'white' ? 'White' : 'Black'}. Play the same moves from memory.`, at: START, moves: line, side, ok: 'That is the whole set-up. You know the moves now.', hint: 'Think back to the line I just showed. The arrow points to the move.' },
  ...(then || []),
  ...quiz.map(q => Q(...q)),
];

export const LESSONS = {
  /* ------------------------------------------------------------ Starting from zero */
  'board-and-pieces': [
    S('Hello, I am the knight, and I will be your coach. This is how every game starts. White moves first, then you take turns.', { at: 1, face: 'happy' }),
    T('The queen starts on her own colour: the white queen on a light square. Tap the white queen.', 1, 'd1', 'That is her. The king stands right beside her.', 'She is in the bottom row, next to the king, on a light square.'),
    S('The rook goes in straight lines, as far as the way is free.', { at: 2 }),
    M('To capture, you move onto the enemy piece and it leaves the board. Take something with the rook.', 3, 'You ran up the open file and took the bishop. Nothing protected it, so it was free.', 'Follow the rook straight up the board until you meet a black piece.'),
    S('The bishop goes diagonally. It never leaves the colour it started on.', { at: 4 }),
    M('Follow the long diagonal and take what you find.', 5, 'From g2 the bishop sees all the way to b7.', 'Start at g2 and go up and to the left, one corner at a time.'),
    S('The queen does both: straight lines and diagonals. That makes her the strongest piece.', { at: 6 }),
    T('The king goes one step in any direction. Tap every square this king can go to.', 7, 'reach d4', 'All eight. But he may never step onto a square an enemy piece attacks.', 'One step only: up, down, sideways and the four diagonals.'),
    T('Now me! I jump in an L: two squares one way, then one to the side. Tap every square the knight can reach.', 8, 'reach d4', 'All eight jumps. And I am the only piece that can leap over others.', 'Go two squares straight, then one to the side. Do that in all four directions.', { face: 'happy' }),
    M('Which black piece can the knight take?', 9, 'Two up and one to the side: f3 to e5. The queen is gone!', 'Two squares up from f3, then one to the left.'),
    S('Pawns walk straight ahead, one step, or two from their starting square. They capture differently: one step diagonally forward.', { at: 10 }),
    M('This pawn can take two pieces. Take the better one.', 11, 'A rook is worth more than a bishop. You know how every piece moves now.', 'A pawn captures diagonally. Which of the two is worth more?'),
  ],
  'special-moves': [
    S('Three moves break the normal rules. Learn them once and nobody will surprise you.', { at: 1 }),
    M('First, castling. The king goes two squares towards a rook and the rook hops over him. Castle now, on either side.', 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1', 'King and rook in one move. The king is safer and the rook is in play.', 'Move the king two squares to the left or to the right. The rook follows by itself.', { moves: 'O-O', alt: 'O-O-O' }),
    Q('When are you not allowed to castle?', ['When your king is in check', 'When your rook is attacked', 'After move ten'], 'You may not castle out of check, through check or into check. The rook may be attacked.'),
    Q('Your king moved earlier and then came back to his square. Can he castle now?', ['No, he has already moved', 'Yes, he is back home', 'Only on the long side'], 'Once the king or that rook has moved, the right is gone for good.'),
    D('Second, en passant. Watch the white pawn go two squares and land beside the black one.', 3, { 1: 'Black takes it as if it had gone only one square. The white pawn disappears.' }),
    M('Your turn, as Black. White has just played a4. Take the pawn in passing.', [3, 1], 'You have to do it at once. One move later the chance is gone.', 'Your pawn goes diagonally, to the empty square behind the white pawn.', { side: 'black' }),
    M('Third, promotion. Walk the pawn to the last row and pick the strongest piece.', 4, 'A new queen. This is why one extra pawn can win a game.', 'One step forward, then choose the queen.'),
  ],
  'check-mate-draw': [
    S('The whole game is about one thing: trapping the enemy king. When a piece attacks him, that is check, and it must be answered at once.', { at: '4r1k1/5ppp/8/8/8/8/3P1PPP/3QKBNR w - - 0 1', arrows: ['r:e8e1'] }),
    M('There are three ways out of check: move the king, take the attacker, or put something in between. Find a way out here.', '4r1k1/5ppp/8/8/8/8/3P1PPP/3QKBNR w - - 0 1', 'Blocked. The king had no square and nothing could take the rook, so a block was the only way.', 'Put a piece on e2, between the rook and your king.', { moves: 'Be2', alt: 'Qe2 Ne2' }),
    Q('A knight gives check. Which defence never works?', ['Putting a piece in between', 'Moving the king', 'Taking the knight'], 'I jump, so there is no line to block.'),
    M('If none of the three works, it is checkmate and the game is over. Give mate.', 2, 'Black’s own pawns shut him in. Remember this picture, you will see it a lot.', 'Look for a check on the last row.'),
    M('Again. The queen needs a protector next to the king.', 3, 'He cannot take her, because your king protects her.', 'Put the queen right beside the black king, on a square your own king touches.'),
    D('And this is how fast it can go wrong. White opens the way to his own king.', 4, { 3: 'Mate after two moves. No block, no capture, no free square.' }),
    Q('Black to move. He is not in check, but he has no legal move. What is the result?', ['A draw: stalemate', 'White wins', 'Black skips his turn'], 'Stalemate. White was a whole queen ahead and gets half a point.', { at: 5, face: 'worried' }),
    S('So when you are far ahead, look twice before every quiet move: does his king still have a square?', { face: 'think' }),
  ],
  'reading-moves': [
    S('Every square has a name: a letter for the column, then a number for the row. That pawn stands on e4.', { at: 1, marks: { e4: 'mark' } }),
    T('Tap the square f3.', START, 'f3', 'Column f, row 3.', 'Letters run along the bottom, numbers up the side.'),
    T('Now c6.', START, 'c6', 'Quick. The names stay the same when you play Black.', 'Find c along the bottom, then go up to row 6.'),
    S('Pieces have a letter too: K for king, Q, R, B, and N for me, because K was taken. A pawn has no letter, so e4 just means a pawn goes to e4.'),
    M('Play Bc4.', [2, 2], 'Bishop to c4. You just read your first move.', 'B is the bishop. Find the one that can reach c4.', { moves: 'Bc4' }),
    Q('What does the x mean in Bxe5?', ['The bishop captures', 'The bishop is lost', 'The move is a mistake'], 'x is a capture. A plus sign is check, and # is checkmate.'),
    D('Now read along while I play a whole short game.', 2, { 0: 'e4: a pawn move, so only the square is written.', 2: 'Bc4: bishop to c4.', 3: 'Nc6: knight to c6.', 5: 'Nf6. This one is a mistake, it forgets f7.', 6: 'Qxf7#: the queen captures on f7, and it is mate.' }),
    Q('How is castling on the king’s side written?', ['O-O', 'O-O-O', 'Kg1'], 'Two circles for the short side, three for the long side.'),
  ],
  'first-captures': [
    S('Now the question that decides most beginners’ games: is it safe to take that? First, what are the pieces worth?', { at: START }),
    Q('A pawn is 1 point. What is a rook worth?', ['5', '3', '9'], 'Rook 5, knight and bishop 3 each, queen 9. The king has no price.'),
    T('Black has one piece that nothing protects. We call it hanging. Tap it.', 1, 'b3', 'The knight on b3. The d5 pawn is safe, because e6 protects it.', 'For each black piece, ask: if I take it, can Black take back?'),
    M('The queen can take the pawn or the knight. Take the safe one.', 2, 'The knight was free. Taking on d5 would have cost you the queen.', 'Which of the two has no protector?'),
    M('Two of your pieces can take the rook, and the bishop protects it. Take with the right one.', 3, 'You give at most a pawn and get a rook. The queen would have been far too expensive.', 'Something will be taken back. Capture with the piece you mind losing least.'),
    Q('A knight takes a protected pawn, and the knight is taken back. How did that go?', ['Won 1, lost 3: bad', 'Won 3, lost 1: good', 'An even trade'], 'Before every capture ask: what will be taken back?', { face: 'think' }),
    Q('Your opponent attacks your unprotected bishop. What can you do?', ['Move it, protect it, take the attacker or block', 'Only move it', 'Nothing, it is lost'], 'Four ways. Look for all of them before you choose.'),
  ],
  'first-game': [
    S('You do not need to memorise openings to start playing. A few rules carry you through the first ten moves.', { at: START, face: 'happy' }),
    D('Watch a healthy start.', 1, { 0: 'A pawn in the centre. It opens lines for the queen and a bishop.', 2: 'A knight comes out and attacks e5.', 4: 'Then the bishop.', 6: 'Castle early. The king is safe and the rook joins in.', 10: 'The last knight. Everything has a job.' }),
    M('You try. White to move: bring out a knight and attack the e5 pawn.', 'moves e4 e5', 'Development with a threat. That is the best kind.', 'Which knight can reach a square that looks at e5?', { moves: 'Nf3' }),
    Q('Which move wastes time in the opening?', ['h3', 'Nf3', 'Bc4'], 'Capablanca names h3 and a3 as the moves beginners lose time on.'),
    S('Now a trap everyone meets. White brings the queen out at once and aims at f7, which only your king protects.', { at: [2, 5], arrows: ['r:h5f7', 'r:c4f7'], side: 'black', face: 'worried' }),
    M('White threatens mate on f7. You are Black. Stop it.', [2, 5], 'f7 is covered, and the queen has gained nothing.', 'Push a pawn that blocks the queen and attacks her.', { side: 'black', moves: 'g6', alt: 'Qe7 Qf6' }),
    M('The queen steps back to f3 and still looks at f7. Develop a piece that blocks her.', [2, 7], 'She has moved twice and you have developed. You are doing fine.', 'A knight move closes the f-file.', { side: 'black', moves: 'Nf6' }),
    Q('Which two questions do you ask before every move?', ['What does his move attack? What can he take after mine?', 'Can I give check? Can I castle?', 'How much time do I have? Who is ahead?'], 'Those two alone will save you a lot of pieces.', { face: 'think' }),
  ],

  /* ------------------------------------------------------------ Stop blundering */
  'why-games-are-lost': [
    S('Tartakower said the winner is the player who makes the next-to-last mistake. At our level it is nearly always a tactic somebody missed.', { at: 1 }),
    T('One white piece is in trouble, even though it has a protector. Tap it.', 1, 'd4', 'A pawn attacks the knight. Losing a knight for a pawn is bad, protected or not.', 'Look for a piece attacked by something cheaper.'),
    S('And it happens to the best. Petrosian, later world champion, was winning here. Then he moved his knight to g5.', { at: 2, side: 'black', face: 'wow' }),
    M('You are Black. What did he forget?', 2, 'His queen was hanging, and he resigned on the spot.', 'Look at every capture you have. Start with the biggest.', { side: 'black' }),
    M('A grandmaster has just walked his king to f4. Punish it.', 3, 'Mate. It was the only king move that allowed it.', 'Look at your checks. One of them comes from far away.', { side: 'black' }),
    M('And the world champion Kramnik, against a computer, played his queen to e3. White to move.', 4, 'Mate in one, missed by the world champion.', 'The knight on f8 protects a square next to the king.'),
    Q('What do all of these mistakes have in common?', ['Nobody looked at the opponent’s forcing moves', 'The openings were bad', 'The players were in a hurry to draw'], 'Checks, captures and threats. Look at his before you make your move.', { face: 'think' }),
  ],
  'safety-check': [
    S('One habit saves more games than any opening: a short safety check before every move. It has four questions.', { at: 3 }),
    S('One: what does his last move do? Two: what are my checks, captures and threats? Three: if I play my move, what are his? Four: one last look before you let go.', { face: 'think' }),
    M('Black to move. Go through your checks first.', 3, 'A back-rank mate. The three pawns that shelter the king are also his prison.', 'Your rook has an open road to the last row.', { side: 'black', moves: 'Re1#' }),
    M('Now you are White in the same position, and it is your move. Give your king some air.', '4r1k1/5ppp/8/8/8/8/5PPP/6K1 w - - 0 1', 'That is called luft. The rook check on e1 is no longer mate.', 'Move one of the pawns in front of the king.', { moves: 'h3', alt: 'h4 g3 g4 f3 f4' }),
    S('Next: before you move a piece, ask what it was guarding. Chigorin was a piece up in a world championship game. Then his bishop left d6.', { at: 1, side: 'black' }),
    M('You are Steinitz, with Black. Punish it.', 1, 'The bishop was guarding h2. One careless move lost the match.', 'What did the bishop on d6 protect? Begin with a check there.', { side: 'black' }),
    M('White to move. The bishop on c6 looks protected. Is it?', 4, 'The rook on c8 could not leave the last row. A weak back rank makes protected pieces loose.', 'If the rook takes back, who guards the back row?'),
    Q('You found a move you like. What comes next?', ['List his checks, captures and threats after it', 'Play it before you change your mind', 'Look for an even better one for five minutes'], 'Moving first and hoping is what Heisman calls Hope Chess. Do not play it.'),
  ],
  'counting': [
    S('When several pieces aim at one square, do not play it out in your head move by move. Count.', { at: 1, side: 'black' }),
    Q('Black wants to push the pawn to e5. How many white pieces would attack it there?', ['6', '4', '5'], 'The f4 pawn, two knights, the bishop and two rooks.', { at: 1, side: 'black', marks: { e5: 'mark' } }),
    Q('And how many black pieces protect e5?', ['6', '5', '4'], 'Bishop, two knights, two rooks and the queen. Six against six, piece for piece equal, so the push is safe.', { marks: { e5: 'mark' } }),
    D('But the number is only half of it. Here Black has three attackers against two defenders, so he takes.', 2, { 0: 'It looks like a free pawn.', 4: 'Count it up: Black won seven points and paid eight.' }, { side: 'black' }),
    Q('What went wrong for Black?', ['His attackers were worth more than the defenders', 'He miscounted the attackers', 'He took with the wrong piece first'], 'Count the pieces, then count their value.'),
    M('Black has just taken on e4, because the bishop protects the knight. White to move: get rid of the protector.', [3, 1], 'The guard is gone, and the knight falls next. Two pieces for a rook.', 'Which piece protects the knight on e4? Take that one.', { moves: 'Rxc6' }),
    M('Last one, and it is a beauty. Black’s queen has just left f7 without protection. Mate him in four.', [5, 4], 'Smothered mate! His own pieces take every square, and only a knight can do it.', 'Start with a knight check on f7. Later you may have to give up the queen.', { from: 4, face: 'happy' }),
  ],
  'time-management': [
    S('Ten minutes over thirty moves is twenty seconds a move. That is enough for a safety check, if you spend it in the right places.', { at: START }),
    Q('White has just played 2.Nf3. You know this position. How long do you think?', ['Five to ten seconds', 'About a minute', 'As long as it takes'], 'Known moves and quiet moves go quickly. You are saving time for later.', { at: 'moves e4 e5 Nf3', side: 'black' }),
    Q('Now the knight has jumped to g5 and two pieces aim at f7. How long?', ['Stop and take real time', 'Five seconds', 'No time, just take something'], 'Pieces are touching and the king is in danger. This is what you saved the time for.', { at: 'moves e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5', side: 'black', arrows: ['r:g5f7', 'r:c4f7'], face: 'worried' }),
    Q('You lost a ten-minute game with six minutes left on your clock. What went wrong?', ['You had time for a check and did not use it', 'Nothing, fast is good', 'You should have resigned earlier'], 'Losing with a full clock is a time problem too.'),
    Q('You are winning and your opponent has ten seconds left. What do you do?', ['Keep playing good moves at your own pace', 'Blitz him', 'Offer a draw'], 'Rushing in a won position is how won positions are lost.'),
    Q('You have thought for a long time and still see no clear answer. What now?', ['Play the best move you have found so far', 'Think until you are sure', 'Try something wild'], 'The long think that ends in a rushed blunder is a classic. Cut it off in time.', { face: 'think' }),
    S('A budget for ten minutes: two for the first fifteen moves, five or six for the middle of the game, two kept for the ending.', { face: 'happy' }),
  ],

  /* ------------------------------------------------------------ Calculation */
  'how-lines-work': [
    S('A line works when every move makes a threat, and the answers run out before the threats do.', { at: [2, 0] }),
    Q('In what order do you search for moves?', ['Checks, captures, threats', 'Threats, pawn moves, checks', 'Whatever looks nice first'], 'The most forcing moves leave him the fewest answers.'),
    M('White is behind, but every move here is forced. Find the mate, starting with a check.', 2, 'Three moves deep, and Black never had a choice.', 'The knight can give check on f6. If the pawn takes it, look at the open g-file.'),
    S('Now the other side of it. Black saw a threat of queen to h6, and answered with a mate threat of his own.', { at: [3, 1], arrows: ['r:e8e1'], face: 'think' }),
    M('But White had a bigger threat all along. Find it.', [3, 1], 'He answered the threat he saw and missed the one that mattered.', 'The most forcing move gives up the queen.', { from: 1 }),
    D('One more trap: the move in between. White takes the knight and expects the king to take back.', 5, { 1: 'He does not. The king steps into the corner, the bishop has the wrong colour, and it is a draw.' }),
    Q('When is his reply really forced?', ['When every other answer is worse', 'When you expect it', 'When he can take something back'], '“He has to take back” is a guess until you have checked.', { face: 'think' }),
  ],
  'calculation': [
    S('Calculating is planning moves in your head without touching a piece. Start by naming two or three candidates, then look at them one by one.', { at: [1, 0] }),
    Q('Which candidates do you look at first?', ['Checks, captures and threats', 'The prettiest move', 'Pawn moves'], 'Even when they look bad. The eye throws out good sacrifices too early.'),
    S('Mistake number one: stopping a move too soon. Black has given up his queen and checks on d1. Both players thought it was mate, and White resigned.', { at: [1, 3], face: 'wow' }),
    M('It was not mate. Save White.', [1, 3], 'One more look would have saved the game.', 'A piece can come back to the first row and block.', { moves: 'Nc1' }),
    S('Mistake number two: calculating with an old picture. Black offered a rook here and planned a bishop check on d6.', { at: 2 }),
    M('Take the rook.', 2, 'Yes, just take it. And now look at his bishop.', 'It is simply there to be taken.'),
    T('Black wants to give check with the bishop, but he cannot. Tap the black piece that is pinned.', 3, 'e7', 'It stands between your rook and his king. After every exchange, read the board again.', 'Follow your rook’s line along the row.'),
    Q('Where may you stop calculating?', ['When there are no more checks, captures or threats', 'After two moves', 'As soon as you win something'], 'And then ask once more: what does he play now?', { face: 'think' }),
  ],
  'visualisation': [
    S('Seeing ahead is not a gift. It is mostly knowing many positions, plus a little practice. Let us practise.', { at: 1, face: 'happy' }),
    Q('Without counting on the board: what colour is f5?', ['Light', 'Dark'], 'f5 is light. Knowing colours by heart helps with every bishop you own.'),
    T('The knight is on b1. Tap every square it can jump to.', 1, 'reach b1', 'Three squares. From the edge I am a lot weaker.', 'Two one way, one to the side. Some jumps would leave the board.'),
    Q('Now in your head: the knight has gone to c3. Where can it jump next?', ['e4', 'd4', 'c5'], 'From c3 to e4. The board did not move, but you saw it.', { face: 'think' }),
    Q('And from e4?', ['g3', 'g4', 'e6'], 'And from g3 it reaches f5.'),
    S('There is your route: c3, e4, g3, f5. Four jumps, and you followed them without touching anything.', { at: 1, arrows: ['g:b1c3', 'g:c3e4', 'g:e4g3', 'g:g3f5'], face: 'happy' }),
    Q('The picture in your head gets blurry halfway. What helps?', ['Stop at a clear position, fix it, and go on from there', 'Guess the rest', 'Start with another line'], 'They are called stepping stones.'),
  ],
  'tactical-motifs': [
    S('Nearly every tactic is one of a few patterns. Learn the names and you start to see them.', { at: 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1' }),
    M('My favourite first. Attack the king and the rook with one jump.', 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', 'A fork. The king must move and the rook is yours.', 'Find a square that touches both e8 and a8.', { moves: 'Nc7+', face: 'happy' }),
    T('A pin: a piece cannot move because something bigger stands behind it. Tap the pinned piece.', 2, 'c6', 'If the knight moved, the king would be in check. So it may not move at all.', 'Follow the bishop’s diagonal.'),
    M('A skewer is a pin turned round: the big piece stands in front. Skewer the king and the queen.', '3q4/8/8/3k4/8/8/8/R3K3 w - - 0 1', 'The king has to step aside, and the queen behind him falls.', 'The king and queen are on the same column. Put your rook on it.', { moves: 'Rd1+' }),
    Q('You capture the piece that protects another one. What is that called?', ['Removing the guard', 'A skewer', 'A fork'], 'You met it in the lesson on counting.'),
    Q('A piece moves away, and the piece behind it attacks something. What is that?', ['A discovered attack', 'A pin', 'A smothered mate'], 'If the piece that moved makes a threat too, you have two threats at once.'),
    Q('What should make you look for a tactic?', ['Loose pieces and an exposed king', 'A closed position', 'A level score'], 'Loose pieces, pieces on one line, a weak back row. See one in his camp and look. See one in yours and fix it.', { face: 'think' }),
  ],

  /* ------------------------------------------------------------ Pieces */
  'piece-values': [
    S('Knight and bishop 3, rook 5, queen 9. You know the numbers. Now let us see when they lie.', { at: START }),
    Q('How many pawns make a fair price for a knight?', ['Three', 'One', 'Five'], 'Three pawns or more, if you really get them.'),
    Q('Capablanca compared two bishops with two knights. Which did he prefer?', ['The two bishops', 'The two knights', 'Neither, they are equal'], 'I do not like it, but he thought the two bishops are almost always better.', { face: 'worried' }),
    D('Now a famous trap for the point counter. White takes on f7.', 1, { 0: 'The knight takes a pawn.', 2: 'The bishop takes the rook.', 3: 'Six points for six. It looks fair.' }),
    Q('A rook and a pawn for a knight and a bishop, in the middle of the game. Who is happier?', ['The side with the two pieces', 'The side with the rook', 'It is exactly equal'], 'Two pieces come into play faster and work together. The rook is still waiting for an open file.'),
    Q('The board empties. What happens to rooks and knights?', ['Rooks get stronger, knights weaker', 'Knights get stronger, rooks weaker', 'Nothing changes'], 'Rooks need room. Knights need company.'),
    Q('And the king in the endgame?', ['He becomes a fighter worth about four points', 'He keeps hiding', 'He is worth nothing'], 'More than a knight, less than a rook. Use him.', { face: 'happy' }),
  ],
  'piece-activity': [
    S('Here is a better measure than points: how many squares does the piece command?', { at: 1 }),
    T('Tap every square this knight could jump to.', '8/8/8/N2b4/8/8/8/8', 'b3 b7 c4 c6', 'Only four from the edge, and the bishop covers every one of them.', 'Two one way, one to the side.', { arrows: [] }),
    T('One of these knights is a star and one is a spectator. Tap the star.', 7, 'd5', 'A pawn protects it and no black pawn can chase it away. That is an outpost.', 'Which one stands in the middle, protected by a pawn?', { face: 'happy' }),
    Q('How many squares does the other knight, on h5, command?', ['4', '8', '6'], 'Half as many. A knight on the rim is dim, and I say that from experience.', { at: 7, marks: { h5: 'bad' } }),
    Q('Look at the white bishop. Why is it worth less than usual?', ['Its own pawns stand on its colour', 'It is on the first row', 'Bishops are always weak'], 'With a bishop, keep your pawns on the other colour.', { at: 2 }),
    Q('Where does a rook want to stand?', ['On a file without pawns', 'In the corner', 'In front of its own pawns'], 'And if it reaches the seventh row, even better.'),
    Q('Lots of open lines, pawns gone from the centre. Which piece is happy?', ['The bishop', 'The knight', 'Both the same'], 'Open position: bishop. Blocked position: me.'),
    S('To improve your position, find your worst piece and ask which square would double its reach. That is often the whole plan.', { face: 'think' }),
  ],
  'when-to-trade': [
    S('A trade looks like nothing happened. But it always helps one side more than the other.', { at: 1 }),
    Q('You are a knight ahead and he offers to swap queens. What do you do?', ['Swap', 'Avoid it', 'Attack instead'], 'Every pair that leaves makes your extra knight count for more.', { face: 'happy' }),
    Q('You are ahead. What should you try not to trade?', ['Pawns', 'Rooks', 'Queens'], 'You need a pawn to make a new queen.'),
    Q('You are attacking his king. Do you trade pieces?', ['No, that helps the defender', 'Yes, always', 'Only the queens'], 'Every swap makes the defence easier.'),
    Q('You have little room and your pieces are tripping over each other. Trades are…', ['Good for you', 'Bad for you', 'Forbidden'], 'Fewer pieces need less room.'),
    Q('Two trades are possible. Which one do you pick?', ['My worst piece for his best one', 'My best piece for his worst one', 'It makes no difference'], 'On paper equal, on the board a gift.'),
    Q('White has a rook, Black a bishop. What do we call that?', ['White is up the exchange', 'White is up a piece', 'Equal material'], 'Rook against knight or bishop: “up the exchange”.', { at: 1, marks: { d1: 'good', e6: 'mark' } }),
    Q('Your opponent is much stronger. Is swapping everything a good plan?', ['No, stronger players are often even better in endgames', 'Yes, it makes it simple', 'Yes, he will get bored'], 'Keep some life in the position.', { face: 'think' }),
  ],

  /* ------------------------------------------------------------ Middlegame */
  'attack': [
    S('An attack is arithmetic: who has more pieces where it matters? If it is you, go, and go with everything.', { at: [1, 0] }),
    Q('Which of these must be true before you attack the king?', ['More of my pieces there than defenders', 'He is short of time', 'I am bored'], 'More pieces, a weak point to aim at, and a centre that holds.'),
    S('The most common attack at our level is the Greek gift: a bishop sacrifice on h7. It works when a knight can check on g5 and the queen can follow.', { at: [1, 0], arrows: ['g:d3h7', 'g:f3g5', 'g:d1h5'] }),
    M('All the conditions are there. Play it: the bishop, then the knight.', [1, 0], 'The king is out in the open, and the queen is on her way.', 'Take on h7 with check first.', { moves: 'Bxh7+ Kxh7 Ng5+', face: 'happy' }),
    M('Now the same idea in one of Capablanca’s positions. Bishop, queen and knight all aim at h7.', 3, 'Mate on h7 can only be stopped by giving up the queen.', 'Bishop first, then a queen check on the h-file, then the knight.'),
    Q('You are not sure the attack works. What then?', ['Improve your position and wait', 'Attack anyway', 'Offer a draw'], 'A failed attack costs the game. A quiet move costs nothing.', { face: 'think' }),
    Q('You have a strong threat. When do you carry it out?', ['When it really wins something', 'At once', 'Never'], 'While the threat hangs in the air, he has to keep guarding against it.'),
  ],
  'defence': [
    S('Most attacks at our level are not sound. Stay calm, find the real threat, and let him pay for the rest.', { at: 1, side: 'black' }),
    T('White’s queen and bishop both aim at one square. Tap it.', 1, 'f7', 'Only your king guards it. That is the real threat, everything else is noise.', 'Follow the queen’s and the bishop’s diagonals. Where do they meet?', { side: 'black' }),
    M('Stop the mate and gain time on the queen.', 1, 'A defence with a threat. The attacker has to move again.', 'A pawn move attacks her and shuts the diagonal.', { side: 'black', moves: 'g6', alt: 'Qe7 Qf6' }),
    M('She goes to f3 and threatens f7 again. Your move.', 'moves e4 e5 Qh5 Nc6 Bc4 g6 Qf3', 'You develop, she runs. That is how these attacks end.', 'Develop a knight to the square that blocks her.', { side: 'black', moves: 'Nf6' }),
    Q('He gives up a piece for an attack. You can take it safely. What now?', ['Take it, survive the attack, win with the extra piece', 'Leave it, it must be a trap', 'Give up something as well'], 'First check that it is safe. Then take it and hold on.'),
    Q('You are under attack. Which trades do you want?', ['His attacking pieces', 'None', 'Only pawns'], 'Every attacker that leaves makes your king safer.'),
    Q('Should you push the pawns in front of your king?', ['Only if you have to', 'Yes, it scares him', 'Always the g-pawn'], 'Pawns do not go back. Every push leaves a hole.', { face: 'think' }),
  ],
  'passive-opponent': [
    S('Sometimes he just sits there. Nothing to attack, nothing to fear. Then you make progress in three steps: space, a weakness, a second front.', { at: 1 }),
    Q('What gives you more space?', ['Pushing pawns, with pieces behind them', 'Trading everything', 'Moving the king up'], 'More space means more choices. Just do not push so far that nobody guards behind.'),
    T('Black has a pawn that no other pawn can protect and that cannot move on. Tap it.', 1, 'c6', 'A backward pawn. Your rook is already looking at it.', 'It is on the column where White has a rook and no pawn.'),
    T('Right in front of it is a square no black pawn can guard. A knight would love it. Tap it.', 1, 'c5', 'A hole. A piece there cannot be chased by a pawn.', 'One step in front of the weak pawn.', { face: 'happy' }),
    Q('How do you go after the backward pawn?', ['Pile up attackers until he runs out of defenders', 'Attack it once', 'Push your own king’s pawns'], 'Counting again: more attackers than defenders.'),
    Q('All his pieces are tied to that pawn. What is the strongest plan?', ['Open a second front on the other side', 'Keep adding attackers', 'Trade the queens'], 'You can switch sides faster than he can. That is what the space was for.', { face: 'think' }),
    Q('How are these games usually won?', ['One pawn, then the endgame', 'A quick mate', 'On time'], 'Win a pawn, trade down, queen it. Slow, but it works.'),
  ],
  'technique': [
    S('Winning material is half the job. The other half is bringing the game home without giving it back.', { at: [1, 0], side: 'black' }),
    Q('You are ahead. What do you trade?', ['Pieces, not pawns', 'Pawns, not pieces', 'Nothing'], 'The endgame comes closer, and you keep the pawn that will become a queen.'),
    S('Here Black is winning. Watch how three relaxed moves turn it round. White is the American champion Marshall.', { at: [1, 0], side: 'black' }),
    D('Black, a pawn to the good soon, feels very safe.', 1, { 1: 'He sees a free pawn and takes it. No danger, he thinks, and looks no further. That is the first mistake.', 3: 'A check that only helps White. Second mistake.', 5: 'And the third. Now White’s rooks come in.', 17: 'Look at the king on g6. White to move…' }, { side: 'black', upto: 18 }),
    M('Now you are White. Finish it.', [1, 18], 'Mate with a pawn. Black had been winning.', 'A little pawn can give check too.', { moves: 'h5#' }),
    Q('Why did Black lose?', ['He felt safe and stopped checking', 'He was behind in material', 'He ran out of time'], 'Being ahead does not switch off his threats. Keep doing the safety check.', { face: 'worried' }),
    Q('The queens and most pieces are gone. Which piece do you wake up?', ['The king', 'The h-pawn', 'None'], 'In the endgame your king is an attacking piece.'),
  ],

  /* ------------------------------------------------------------ Endgames */
  'endgames-first': [
    S('Capablanca starts his book with the end of the game. With few pieces you see what each one can really do.', { at: 1 }),
    Q('What changes for the king in the endgame?', ['He comes out and fights', 'He hides even better', 'He may castle again'], 'He leads his pawns and hunts the other ones.'),
    Q('Only kings and pawns are left, and you have one pawn more. How often does that win?', ['More than nine times in ten', 'About half the time', 'Almost never'], 'With pieces still on the board it is only a bit more than half. That tells you when to trade.', { face: 'happy' }),
    Q('A position where having to move ruins everything. What is it called?', ['Zugzwang', 'Stalemate', 'Checkmate'], 'German for “compulsion to move”. Endgames are full of it.'),
    S('This is one of the pictures to know: your king in front of the pawn, with a square between them. With White to move, it wins.', { at: 1, marks: { f4: 'good', e2: 'good' } }),
    Q('Which endgames do you learn first?', ['The basic checkmates', 'Rook endings', 'Bishop against knight'], 'Then king and pawn, then two rook positions. That is really all you need for a long time.'),
  ],
  'basic-mates': [
    S('A rook cannot mate alone. A queen cannot either. Your king has to help. Let us see how.', { at: [2, 0] }),
    M('Start by putting up a fence. Shut the black king in on the last row.', [2, 0], 'He can only walk along the edge now.', 'Which row does the rook need to stand on?', { moves: 'Ra7' }),
    D('Now watch my king walk over. The rook holds the fence the whole time.', [2, 1], { 9: 'Beside him, not in front of him.', 11: 'Now the rook comes closer.', 16: 'He is in the corner, and there is only one move left for him.' }, { from: 1, upto: 18 }),
    M('Finish it.', [2, 18], 'The king guards the squares in front, the rook takes the last row.', 'A rook check on the last row.', { moves: 'Rc8#' }),
    S('With the queen it is even faster, but there is one danger.', { at: '7k/8/6K1/8/8/8/8/5Q2 w - - 0 1', face: 'worried' }),
    M('White to move. One queen move is mate, another one is a draw. Choose well.', '7k/8/6K1/8/8/8/8/5Q2 w - - 0 1', 'Mate. Queen to f7 would have left him without a move, and that is stalemate.', 'He must be in check at the end.', { moves: 'Qf8#' }),
    Q('Black to move. What is the result?', ['A draw', 'White wins', 'Black is mated'], 'No check and no move: stalemate. Watch out for the queen a knight’s jump from the corner.', { at: 6 }),
    Q('What do you ask before every quiet queen move?', ['Does his king still have a square?', 'Can I promote something?', 'Is my queen protected?'], 'Unless your move is mate, he needs a move.', { face: 'think' }),
  ],
  'king-and-pawn': [
    S('One king, one pawn, against a king. Nearly every ending can turn into this one, so it is worth ten minutes of your life.', { at: [3, 0] }),
    Q('Where does your king belong?', ['In front of the pawn', 'Behind the pawn', 'Beside the enemy king’s corner'], 'King first, pawn later. He clears the road.'),
    T('The key squares: if your king reaches one of them, the pawn gets through. For this c-pawn there are three, two rows in front of it. Tap them.', '8/8/8/8/8/8/2P5/8', 'b4 c4 d4', 'The square two ahead, and its two neighbours.', 'Go two squares up from c2. Then take the squares on both sides as well.'),
    M('White to move. Only one king move wins. Think of the key squares: b6, c6 and d6.', 11, 'Straight for b6. Taking the opposition would only have drawn.', 'Which step gets you closest to b6, on the side away from the black king?'),
    Q('The kings face each other with one square between them. Black has to move. Who is happy?', ['White: Black has to give way', 'Black: he has the move', 'Nobody'], 'That is the opposition. The one who does not have to move has it.', { at: 7, face: 'happy' }),
    S('Now a race. Can the king catch this pawn? Draw a square from the pawn to the last row. If he can step into it, he catches it.', { at: 15, marks: { f4: 'mark', b4: 'mark', b8: 'mark', f8: 'mark' }, side: 'white' }),
    M('You are Black. Step into the square.', 15, 'You are in, and you will catch it.', 'Which step takes you to the edge of the square?', { moves: 'Kb4', side: 'white' }),
    Q('White has a pawn on the edge, and your king sits in the corner in front of it. Result?', ['A draw', 'White wins', 'You win'], 'He can never be driven out. The rook’s pawn is the worst one to have.', { at: 16 }),
  ],
  'pawn-endings': [
    S('Pawn endings are exact. One wrong step and a win becomes a draw. So we count.', { at: [1, 0] }),
    M('Two pawns against one. Pushing at once does not win. Which piece has to work first?', [1, 0], 'The king first. He goes round, and then the pawns roll.', 'Leave the pawns alone. Walk the king towards the seventh row.', { moves: 'Kd7' }),
    M('You are Black. White has just pushed a pawn to a4. Stop two pawns with one.', [7, 1], 'One pawn holds two. Capablanca called it one of the main weapons of a master.', 'Meet the pawn head-on. Then ask what the b-pawn can still do.', { moves: 'a5', side: 'black', face: 'happy' }),
    M('Three against three, and White is much closer to queening. Break through! Give up two pawns to free the third.', [11, 0], 'Two pawns gone, and nobody can catch the last one.', 'Begin with the pawn in the middle.'),
    Q('Your pawn and his pawn both run. What do you do first?', ['Count who gets there first', 'Push and hope', 'Take the nearest pawn'], 'Count your moves, count his, and see who moves first.', { face: 'think' }),
    M('White is a pawn down. The close opposition is not possible, so take it from far away.', [15, 0], 'The distant opposition. With care, White now holds the draw.', 'Put your king on the first row, with an odd number of squares between the kings.', { moves: 'Kh1' }),
    Q('There are pawns on both sides of the board. Which one do you push first?', ['The one with no enemy pawn in its way', 'The one on the edge', 'The one closest to my king'], 'It is on its way to becoming a passed pawn.'),
  ],
  'rook-endings': [
    S('Rook endings come up more than any other. Two positions are enough to start with: one wins, one draws.', { at: [1, 0], face: 'happy' }),
    S('This one wins. It is called the Lucena position. White’s king is in front of his pawn, but he cannot get out.', { at: [1, 0] }),
    M('First, chase the black king one file further away.', [1, 0], 'Now there is room to come out.', 'Give a check with the rook.', { moves: 'Rd1+' }),
    M('Now the key move. Bring the rook to the fourth row. You will see why in a moment.', [1, 2], 'The first stone of the bridge.', 'Stay on the d-file and go up to row 4.', { moves: 'Rd4' }),
    D('The king walks out, and Black checks him all the way.', [1, 3], { 11: 'Check again. But now the rook is standing exactly right.' }, { from: 3, upto: 12 }),
    M('Block the check and the game is won.', [1, 12], 'The bridge is built. Nothing stops the pawn now.', 'Put the rook between the king and the black rook.', { moves: 'Rb4' }),
    S('Now you are the one without the pawn. This is the Philidor position. Your rook stays on the third row and keeps his king out.', { at: [4, 0], marks: { a3: 'good', e3: 'mark' } }),
    M('He has pushed his pawn to e3, so his king has nowhere to hide. Leave the row and get far away.', [4, 5], 'From far behind you can check forever. A draw.', 'Go to the other end of the board on the same column.', { moves: 'Rb8', alt: 'Rb7', face: 'think' }),
  ],
  'other-endings': [
    S('Three small things that save half points all your life. The first is about rooks and passed pawns.', { at: 1 }),
    Q('White’s rook stands behind the pawn on the b-file, Black’s in front. Which rook gets better as the pawn walks?', ['The one behind', 'The one in front', 'Both the same'], 'Rooks belong behind passed pawns, yours and his.', { at: 1, marks: { b1: 'good', b8: 'bad' } }),
    S('Second: a queen against a pawn one step from queening. Checks force his king in front of his own pawn.', { at: 3 }),
    M('He blocks his own pawn, so you have one free move. What do you do with it?', 3, 'One step closer. Then you repeat it, until your king is there.', 'Your king is far away. Use the time for him.', { moves: 'Kc6', alt: 'Kb6 Kc7' }),
    Q('The same with a pawn on the edge. When his king is pushed into the corner…', ['Any quiet move is stalemate', 'He is mated', 'The pawn is lost'], 'So a pawn on the a- or h-file usually draws. The c- and f-pawn have a trick like it.', { at: 5, face: 'worried' }),
    S('Third: White is a bishop and a pawn ahead, and it is a draw. The pawn queens on a dark square, and the bishop only sees light ones.', { at: 6, marks: { h8: 'mark' } }),
    Q('What does Black have to do?', ['Stay in the corner', 'Attack the bishop', 'Run to the centre'], 'He cannot be driven out. Remember it when you are the one who is losing.'),
    Q('Each side has one bishop, on different colours. You are a pawn ahead. Is that easy to win?', ['No, these endings are often drawn', 'Yes, always', 'Only for White'], 'Avoid them when you are ahead. Aim for them when you are behind.', { face: 'think' }),
  ],

  /* ------------------------------------------------------------ Opening principles */
  'opening-principles': [
    S('The opening has one purpose: get your pieces out quickly. Everything else follows from that.', { at: START }),
    T('Four squares matter most. Tap the centre.', START, 'd4 e4 d5 e5', 'Pieces that control these can go anywhere.', 'The four squares in the very middle.'),
    D('Here are the principles in a real opening, move by move.', 2, { 2: 'Develop and attack in one move.', 3: 'Develop and defend.', 4: 'Both sides bring knights out first.', 6: 'Now a bishop, to an active square.', 8: 'The king is safe, and the rook joins in.', 10: 'A pawn move with a reason: it opens the way for the other bishop.', 12: 'Seven moves, and everything is ready.' }),
    Q('Which comes out first as a rule?', ['Knights', 'Bishops', 'The queen'], 'You usually know where a knight belongs. I approve.', { face: 'happy' }),
    Q('Your knight stands well on f3. Should you move it again on move four?', ['Not without a good reason', 'Yes, forward is better', 'Yes, to surprise him'], 'Move each piece once until everyone is out.'),
    Q('Why keep the queen at home at first?', ['She gets chased and you lose time', 'She is not allowed to move', 'She is weak'], 'Every attack on her develops one of his pieces.'),
    M('White to move. Get the king to safety.', 'moves e4 e5 Nf3 Nc6 Bc4 Bc5', 'Castled on move four. Lovely.', 'King two squares to the right.', { moves: 'O-O' }),
  ],
  'opening-map': [
    S('You will meet the same few openings again and again. For each one, you need the idea and one good answer.', { at: START }),
    M('You are Black. White’s queen comes out to h5 and attacks e5. Protect it with a developing move.', 'moves e4 e5 Qh5', 'Pawn safe, knight out.', 'Which knight can protect e5?', { side: 'black', moves: 'Nc6' }),
    M('Then the bishop joins in and threatens mate on f7.', 'moves e4 e5 Qh5 Nc6 Bc4', 'You will answer this one in your sleep soon.', 'Attack the queen with a pawn.', { side: 'black', moves: 'g6', alt: 'Qe7 Qf6' }),
    M('The Italian. White’s bishop looks at f7. Choose the quiet answer that also stops the knight from jumping to g5.', 'moves e4 e5 Nf3 Nc6 Bc4', 'Your queen still guards g5, so the knight stays home.', 'Bring your bishop to the same kind of square.', { side: 'black', moves: 'Bc5' }),
    M('White plays the London, with the bishop on f4. Hit the centre with a pawn.', 'moves d4 d5 Nf3 Nf6 Bf4', 'And your queen can go to b6 next, where she looks at b2.', 'Use the c-pawn, before a knight stands in front of it.', { side: 'black', moves: 'c5' }),
    M('Now you are White. Black defends e5 with a small pawn move. Take the centre.', 'moves e4 e5 Nf3 d6', 'Capablanca’s answer too: at once, before Black is ready.', 'Your other centre pawn wants to move.', { moves: 'd4' }),
    M('Black meets e4 with d5. Take the pawn, and then attack the queen when she takes back.', 'moves e4 d5', 'You develop, she has to move again. You are a move ahead.', 'Capture first. Then find a knight move that attacks her.', { moves: 'exd5 Qxd5 Nc3' }),
    M('Black plays the pawn to d6 and lets you have the centre. What do you say?', 'moves e4 d6', 'Thank you very much.', 'Put a second pawn next to the first.', { moves: 'd4', face: 'happy' }),
  ],
  'opening-traps': [
    S('Every trap punishes a broken rule. Learn them from both sides.', { at: 1 }),
    S('Black’s bishop pins the knight to your queen. So the knight cannot move. Or can it?', { at: 1, arrows: ['r:g4d1'], face: 'think' }),
    M('Show him. Start by opening the centre, then ignore the pin.', 1, 'Mate with three small pieces while he was busy taking your queen. It is called Légal’s mate.', 'Take on e5. When he takes back with the knight, take that knight as well.', { face: 'happy' }),
    M('A loose bishop on g4 again. Win it with a check first.', [3, 1], 'A pawn up and a better position. Loose pieces drop off.', 'Give up the bishop on f7. Then your knight has a check that also attacks g4.', { from: 1 }),
    T('All these traps begin on the same weak square. Tap the point only the black king protects.', 4, 'f7', 'And for White it is f2. Check both of them in every opening.', 'It is next to the king, and the bishop on c4 is staring at it.'),
    M('You are Black in the Two Knights, and White has just taken on d5. Do not take back! Find the better move.', 'moves e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5', 'It hits the bishop and avoids the Fried Liver.', 'Attack the bishop on c4 with a knight.', { side: 'black', moves: 'Na5' }),
    D('This is what happens if you do take back.', 6, { 9: 'The natural move…', 10: '…and the knight crashes in.', 14: 'Your king is in the middle of the board. You may survive it, but it is no fun.' }, { side: 'black' }),
  ],

  /* ------------------------------------------------------------ Openings */
  'op-italian': O({
    idea: 'The Italian Game: two pieces out, and the bishop on c4 stares at f7. Simple and strong, a good first opening for White.',
    line: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O',
    c: { 2: 'The knight attacks e5.', 4: 'The Italian bishop. It aims at f7.', 6: 'A quiet pawn with a plan: it prepares d4 later.', 8: 'Protects e4. No hurry.', 10: 'The king is safe. Now the slow fight begins.' },
    quiz: [['What is the pawn on c3 for?', ['To support d4', 'To give the queen a square', 'To stop a check'], 'Later you push d4 and take over the centre.'],
      ['Which square is the bishop on c4 aiming at?', ['f7', 'd5 only', 'b5'], 'Next to the black king, and only he guards it.']],
  }),
  'op-london': O({
    idea: 'The London System: the same solid set-up against almost everything. Bishop to f4 first, then the pawns around it.',
    line: 'd4 d5 Bf4 Nf6 e3 e6 Nd2 Bd6 Bg3 O-O Bd3',
    c: { 2: 'The bishop comes out before the e-pawn locks it in.', 4: 'Now e3 is fine: the bishop is already outside.', 8: 'He offers a trade, and we step back. If he takes, our h-file opens.', 10: 'The other bishop looks at h7.' },
    quiz: [['Why does the bishop come out before e3?', ['After e3 it would be shut in', 'To attack c7 at once', 'It has to, by the rules'], 'That is the whole idea of the London.'],
      ['Black’s queen goes to b6. What is she looking at?', ['The pawn on b2', 'The king', 'The bishop on f4'], 'The bishop left c1, so b2 has lost its guard. Keep an eye on it.']],
  }),
  'op-four-knights': O({
    idea: 'The Four Knights: my kind of opening. All four of us come out, and nobody does anything silly.',
    line: 'e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5 Bb4 O-O O-O d3 d6',
    c: { 4: 'Protects e4 and develops.', 5: 'Four knights, all in the right place.', 6: 'The bishop leans on the knight that guards e5.', 7: 'Black does exactly the same.', 10: 'Protects e4 and opens the way for the last bishop. Bishop to g5 comes next.' },
    quiz: [['What is the bishop on b5 attacking?', ['The knight that guards e5', 'The king', 'The pawn on b7'], 'Pressure on a defender is pressure on the thing it defends.'],
      ['Which piece does White want to develop next?', ['The bishop, to g5', 'The queen, to h5', 'The a-pawn'], 'There it pins the knight on f6.']],
  }),
  'op-early-queen': [
    S('Some opponents bring the queen out on move two and hope for a quick mate. You will learn to be happy when you see it.', { at: 'moves e4 e5 Qh5', side: 'black', face: 'happy' }),
    D('Watch how Black answers.', START, { 2: 'She attacks e5 already.', 3: 'Protect it with a knight.', 4: 'Now f7 is attacked twice. Mate is threatened.', 5: 'The pawn closes the diagonal and hits the queen.', 6: 'She threatens f7 again.', 7: 'The knight blocks, and Black is better developed.' }, { moves: 'e4 e5 Qh5 Nc6 Bc4 g6 Qf3 Nf6', side: 'black' }),
    { k: 'move', line: true, t: 'Now you are Black. Beat the attack from memory.', at: START, moves: 'e4 e5 Qh5 Nc6 Bc4 g6 Qf3 Nf6', side: 'black', ok: 'The attack is over, and White’s queen is in the way of his own knight.', hint: 'Protect e5, then chase the queen, then block.' },
    M('What if Black forgets f7? You are White here, just this once. Punish it.', 'moves e4 e5 Qh5 Nc6 Bc4 Nf6', 'Scholar’s mate. Now you know what to watch for.', 'Two pieces attack f7. Take it with the bigger one.', { moves: 'Qxf7#' }),
    Q('Why is the early queen bad in the long run?', ['Every attack on her develops a piece for Black', 'She is always lost', 'White may not castle any more'], 'She runs, you develop.'),
  ],
  'op-scandinavian': O({
    side: 'black', idea: 'The Scandinavian: Black asks the question on move one. You always get the same kind of position, so there is little to learn.',
    line: 'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 Bf5',
    c: { 1: 'Straight at the centre pawn.', 3: 'The queen takes back.', 4: 'White gains a move by attacking her.', 5: 'She steps to a5, where she is hard to reach.', 7: 'Now develop as fast as you can.', 9: 'The bishop comes out before e6. That is important.' },
    quiz: [['What is the price Black pays?', ['A move, because the queen is chased', 'A pawn', 'The right to castle'], 'So do not lose more time after that.'],
      ['Why does the bishop go to f5 before the pawn goes to e6?', ['Otherwise the pawn shuts it in', 'To attack the king', 'To protect the queen'], 'The same idea as in the London.']],
  }),
  'op-pirc': O({
    side: 'black', idea: 'The Pirc: you let White build a big centre, tuck your king away, and then attack that centre from the side.',
    line: 'e4 d6 d4 Nf6 Nc3 g6 Nf3 Bg7 Be2 O-O O-O',
    c: { 1: 'A modest start.', 3: 'Attacks e4, so White has to protect it.', 5: 'Making a home for the bishop.', 7: 'The bishop looks down the long diagonal.', 9: 'The king is safe. Now you can strike in the centre.' },
    quiz: [['How does Black fight back later?', ['With …e5 or …c5 against the centre', 'With an early queen attack', 'By trading all the pawns'], 'If you never strike, White’s centre will crush you.'],
      ['You are White against this. What is the simple recipe?', ['Take the centre, develop and castle', 'Attack at once with the h-pawn', 'Copy his moves'], 'He gave you the centre. Take it.']],
  }),
  'op-vienna': O({
    idea: 'The Vienna: a knight to c3 first, so the f-pawn stays free to run. A sharper cousin of the Italian.',
    line: 'e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4 Nf3',
    c: { 2: 'It protects e4 and does not block the f-pawn.', 4: 'And there it goes.', 5: 'The right answer: hit back in the centre.', 8: 'Develop, and take away the queen check on h4.' },
    then: [Q('Why does Black not just take the pawn on f4?', ['White pushes e5 and the knight has to run', 'It is not allowed', 'White mates in two'], 'After 3…exf4 4.e5 the knight has no good square.', { at: 'moves e4 e5 Nc3 Nf6 f4', arrows: ['o:e5f4'] })],
    quiz: [['What does Nc3 have over Nf3 here?', ['The f-pawn is free to move', 'It attacks e5', 'It lets you castle faster'], 'Knight to f3 would stand in its way.']],
  }),
  'op-reti': O({
    idea: 'The Réti: a knight first, and no pawn in the centre yet. You castle quickly and decide later what to attack.',
    line: 'Nf3 d5 g3 Nf6 Bg2 c6 O-O Bg4 d3',
    c: { 0: 'The knight stops Black from playing e5.', 2: 'Making room for the bishop.', 4: 'It looks at d5 along the long diagonal.', 6: 'Castled on move four.', 8: 'Later you push e4 with everything behind it.' },
    quiz: [['How does White fight for the centre here?', ['From a distance, with pieces', 'With two pawns at once', 'He does not care about it'], 'The bishop and the knight watch it first. The pawns come later.'],
      ['Which push is White preparing with d3?', ['e4', 'a4', 'h4'], 'Knight to d2, then e4.']],
  }),
  'op-ruy': O({
    idea: 'The Ruy Lopez, or Spanish. The bishop goes to b5 and leans on the knight that guards e5. Champions have played it for centuries.',
    line: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3',
    c: { 4: 'The Spanish bishop.', 5: 'He asks: are you taking, or going?', 6: 'We keep the bishop.', 8: 'Castle and let him have e4 if he dares. We get it back.', 10: 'The rook protects e4.', 12: 'Now the bishop looks at f7 again.', 14: 'A home for the bishop on c2, and support for d4.' },
    quiz: [['White castles while e4 is attacked. Why is that all right?', ['He wins the pawn back on the open e-file', 'He did not notice', 'The pawn is protected'], 'With the rook on e1, Black’s king and pawn on the e-file get uncomfortable.'],
      ['What is the pawn on c3 for?', ['It supports d4 and gives the bishop c2', 'It stops the castling', 'It attacks b4'], 'Two jobs for one pawn.']],
  }),
  'op-kings-gambit': O({
    idea: 'The King’s Gambit: White gives a pawn on move two for open lines. Brave, a little wild, and great fun.',
    line: 'e4 e5 f4 exf4 Nf3 g5 h4 g4 Ne5',
    c: { 2: 'A pawn, as a present.', 3: 'Black takes it.', 4: 'First things first: this stops the queen check on h4.', 5: 'Black holds on to the pawn.', 6: 'So we attack his pawn chain at once.', 8: 'The knight jumps in and looks at f7 and g4.' },
    quiz: [['What is the danger for White?', ['His own king gets open', 'He loses the queen', 'He cannot develop'], 'The f-pawn was one of the king’s guards.'],
      ['Why knight to f3 on move three?', ['It stops …Qh4+', 'It attacks f4', 'It has to protect e4'], 'Otherwise the black queen gives a nasty check.'],
      ['You are Black and do not want to take the pawn. What is a good reply?', ['Hit back with …d5', 'Protect it with …f6', 'Copy with …f5'], 'The Falkbeer. Active and simple.']],
  }),
  'op-scotch': O({
    idea: 'The Scotch: White opens the centre on move three. No waiting, clear plans, and less theory than the Spanish.',
    line: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3 Qf6 c3',
    c: { 4: 'Opens the centre at once.', 6: 'A knight in the middle of the board. A fine place.', 7: 'He attacks it.', 8: 'We protect it and develop.', 9: 'Attacked again.', 10: 'Protected again. The knight stays.' },
    quiz: [['What does White get out of d4?', ['Open lines and space', 'An extra pawn', 'A closed centre'], 'Both of his bishops can move now.'],
      ['The knight on d4 is attacked twice. What do you do?', ['Count the attackers and protect it enough times', 'Move it back at once', 'Ignore it'], 'Counting works in openings too.']],
  }),
  'op-queens-gambit': O({
    idea: 'The Queen’s Gambit: White offers the c-pawn to pull Black away from the centre. It is hardly a gambit, because you get the pawn back.',
    line: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3',
    c: { 2: 'Take it if you like.', 3: 'Black declines and holds d5.', 4: 'More pressure on d5.', 6: 'The bishop pins the knight, which also guards d5.', 8: 'Now the other bishop can come out.', 10: 'Everything leans on d5.' },
    then: [M('And if Black does take on c4? Take the centre while he is busy.', 'moves d4 d5 c4 dxc4', 'And your bishop already looks at c4. The pawn comes back.', 'Put a second pawn next to the first.', { moves: 'e4', alt: 'e3 Nf3' })],
    quiz: [['Which square is the whole fight about?', ['d5', 'a4', 'h7'], 'The pawn, the knight and the bishop all push against it.']],
  }),
  'op-caro-kann': O({
    side: 'black', idea: 'The Caro–Kann: solid as a wall. The pawn on c6 prepares d5, and your bishop still gets out.',
    line: 'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5',
    c: { 1: 'Prepares d5.', 3: 'And there it is. If he takes, you take back with a pawn.', 4: 'White gains space.', 5: 'Your bishop is out before e6. That is the big difference from the French.', 7: 'Now the wall closes behind it.', 9: 'And you attack his centre from the side.' },
    quiz: [['What is the big plus over the French Defence?', ['The bishop gets out before …e6', 'You win a pawn', 'You castle sooner'], 'In the French that bishop often sits at home for a long time.'],
      ['How do you attack White’s pawn chain?', ['With …c5', 'With …h5', 'With the queen'], 'Hit the pawn on d4. It holds up the whole chain.']],
  }),
  'op-kings-indian': O({
    side: 'black', idea: 'The King’s Indian: you let White have the centre, castle behind your bishop, and then go for his king.',
    line: 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5',
    c: { 3: 'A home for the bishop.', 5: 'It looks at d4 along the long diagonal.', 7: 'This stops e5.', 9: 'The king is safe.', 11: 'Now you hit back in the centre.' },
    quiz: [['White takes nothing and closes the centre with d5. Where do you attack?', ['On the king’s side, with …f5', 'On the queen’s side', 'Nowhere, you wait'], 'White goes left, you go right. It becomes a race.'],
      ['Why can you let White have such a big centre?', ['Your pieces attack it from a distance', 'The centre does not matter', 'He will run out of time'], 'But you have to strike in time. That is what …e5 is for.']],
  }),

  /* ------------------------------------------------------------ Getting better */
  'analyse-your-games': [
    S('The best chess book you will ever own is your own list of games. Every mistake in it is one you are likely to make again.', { at: 1, face: 'happy' }),
    Q('The game is over. What do you do first?', ['Write down what I was thinking at the key moments', 'Switch on the engine', 'Start the next game'], 'Your reasons fade quickly. The moves are saved anyway.'),
    Q('When does the engine come in?', ['After I have looked through it myself', 'Right away', 'Never'], 'First your own view, then the answer sheet.'),
    S('Now an example. White looked at this position and took a pawn with the rook.', { at: 1, arrows: ['o:d1d5'] }),
    M('You are Black, and White has just taken on d5. Show why it was a blunder.', '4r1k1/5ppp/8/3R4/8/8/5PPP/6K1 b - - 0 1', 'The rook left the first row. The report would mark that with two question marks.', 'His first row is empty.', { side: 'black', moves: 'Re1#', face: 'wow' }),
    Q('Which question of the safety check would have saved him?', ['What are his checks after my move?', 'Is my king castled?', 'How many pawns do I have?'], 'For every blunder, find the question you skipped. That is the real lesson.', { face: 'think' }),
    Q('The report shows two blunders and nine small inaccuracies. What do you work on?', ['Only the two blunders', 'All eleven', 'The opening moves'], 'At this level the blunders decide the game. Leave the rest.'),
  ],
  'training-plan': [
    S('One last thing: what to do with the time you have. Playing is not the same as training.', { at: 1 }),
    Q('What is the heart of your training?', ['My own games, looked at honestly', 'Learning openings', 'Watching videos'], 'Your games show you what to fix.'),
    Q('Which games teach you more?', ['Slower ones', 'Bullet', 'It makes no difference'], 'You need time to practise thinking. If you can, play 15+10 rather than 10+0.'),
    Q('Two ways to do puzzles: easy ones again and again, or hard ones slowly. Which is right?', ['Both', 'Only easy ones', 'Only hard ones'], 'Easy ones for the eye, hard ones for the calculation.'),
    Q('What should you study last?', ['Openings', 'Endgames', 'Tactics'], 'Capablanca put them last in his book too.'),
    M('Endgames you learn by doing. Here is an old friend: mate in one.', '1k6/8/1K6/8/8/8/8/2R5 b - - 0 1', 'You could not do that when we met.', 'A rook check on the last row.', { lead: 'Ka8', moves: 'Rc8#', face: 'happy' }),
    S('A little every day beats a lot on Sunday. I will be here. See you at the board.', { face: 'happy' }),
  ],
};

/**
 * What stands on the trail between the lessons, after the chapter named.
 * puzzles: n puzzles of one theme, at your level. play: a position of that chapter against the engine.
 * go: another page of the site; it is ticked once `kind` has been done there.
 */
const pz = (cat, title, sub, n = 5) => ({ k: 'puzzles', cat, title, sub, n });
const play = (block, title, sub) => ({ k: 'play', block, title, sub });
const go = (href, kind, title, sub) => ({ k: 'go', href, kind, title, sub });
export const STOPS = {
  'check-mate-draw': pz('mate1', 'Three puzzles', 'Mate in one', 3),
  'first-captures': pz('hanging', 'Three puzzles', 'Take the free piece', 3),
  'first-game': go('#/spar/free-white', 'spar', 'Your first game', 'Against a gentle bot'),
  'safety-check': pz('backrank', 'Five puzzles', 'Back-rank mates'),
  'counting': pz('removedefender', 'Five puzzles', 'Capture the defender'),
  'time-management': go('#/review', 'review', 'Your last game', 'The knight goes over it with you'),
  'how-lines-work': pz('intermezzo', 'Five puzzles', 'The move in between'),
  'visualisation': go('#/vision', 'vision', 'Board Vision', 'One short sprint'),
  'tactical-motifs': pz('fork', 'Five puzzles', 'Forks'),
  'piece-activity': play('b17', 'Hold the draw', 'A bishop down, in the corner'),
  'attack': pz('f2f7', 'Five puzzles', 'Attacking f2 and f7'),
  'defence': pz('defensive', 'Five puzzles', 'Find the defence'),
  'technique': go('#/review', 'review', 'Your last game', 'The knight goes over it with you'),
  'basic-mates': play('b7', 'Mate with the rook', 'Play it out yourself'),
  'king-and-pawn': play('b8', 'Win with one pawn', 'Play it out yourself'),
  'pawn-endings': pz('pawnend', 'Five puzzles', 'Pawn endings'),
  'rook-endings': play('b5', 'Build the bridge', 'Play it out yourself'),
  'opening-map': go('#/spar/wayward-queen', 'spar', 'Meet the early queen', 'The bot plays it against you'),
  'opening-traps': pz('sacrifice', 'Five puzzles', 'Sacrifices'),
  'op-italian': go('#/spar/italian', 'spar', 'Try the Italian', 'A game against the bot'),
  'op-early-queen': go('#/review', 'review', 'Your last game', 'The knight goes over it with you'),
  'op-pirc': pz('pin', 'Five puzzles', 'Pins'),
  'op-ruy': pz('discovered', 'Five puzzles', 'Discovered attacks'),
  'op-queens-gambit': go('#/spar/queens-gambit', 'spar', 'Meet the Queen’s Gambit', 'A game against the bot'),
  'op-kings-indian': pz('mate2', 'Five puzzles', 'Mate in two'),
};
