"""Part: Stop blundering. Sources: Wikipedia (Blunder, Glossary, Time trouble, de Groot, Kotov);
modern coaches are cited as reported, not quoted."""
from booklib import *
from c00_sources import wp

part('safety', 'Stop blundering', 'The fastest rating points available to you: a short check before every move.')

W_BL, W_GL, W_TT = wp('Blunder (chess)'), wp('Glossary of chess'), wp('Time trouble')
W_DG, W_KO, W_BR, W_TA, W_CM = wp('Adriaan de Groot'), wp('Alexander Kotov'), wp('Back-rank checkmate'), wp('Savielly Tartakower'), wp('Candidate move')

# =============================================================================================
chapter('why-games-are-lost', 'Why games are lost at this level', 'Not openings, not strategy: pieces left hanging and threats that were never looked at.', 10)

quote(W_BL, 'In chess, a blunder is a critically bad mistake', 'is an important skill in chess.')
quote(W_BL, 'Especially among amateur and novice players', 'simple tactical errors.')
quote(W_TA, 'The blunders are all there on the board', 'next-to-last mistake.', loc='quotations attributed to Tartakower')
note('Look at your own losses: how early they ended, and how much time was left.')
points([
    ('Dan Heisman, whose beginner column Wikipedia credits for the checks–captures–threats principle, is reported as putting it this way: most games between lower-rated players are won, or could be won, on tactics — so piece safety comes before everything else.', ['heisman', W_BL]),
    ('"Beginners are more likely to succumb to back-rank checkmate, as they are more likely to miss threats in general."', [W_BR]),
])
h2('It happens to world champions too')
quote(W_BL, 'What qualifies as a blunder rather than a normal mistake', 'might be called a blunder.')
solve('1rb2r1k/1p1n2q1/p2Q2p1/P2Npn1p/2P1N2P/6P1/1R3PB1/1R5K w - - 0 36', 'Ng5 Nxd6', lead=True, src=W_BL,
      title='Petrosian – Bronstein, Candidates Tournament 1956', cap='A future World Champion, in a winning position.',
      prompt='Black to move after 36.Ng5. What did White overlook?',
      explain='he overlooked that the queen was en prise, played 36.Ng5?? and resigned after 36...Nxd6.')
solve('8/5p1k/2p3p1/3p1PQp/3P3P/4PPK1/8/1q6 w - - 0 69', 'Kf4 Qb8#', lead=True, src=W_BL,
      title='Beliavsky – Johannessen, Linares 2002', prompt='Black to move after 69.Kf4.',
      explain='Alexander Beliavsky played 69.Kf4??, however, overlooking the response 69...Qb8#.')
solve('5N1k/q5p1/7p/4P3/pp2Q3/8/1P4PP/2b4K b - - 0 34', 'Qe3 Qh7#', lead=True, src=W_BL,
      title='Deep Fritz – Kramnik, Bonn 2006', cap='The reigning World Champion allows mate in one.', prompt='White to move after 34...Qe3.',
      explain='ed: 34...Kg8 would have held. Nobody is immune — the difference between players is how often it happens.')
drill('#/puzzles/hanging', 'Hanging-piece puzzles', 'Take what is left en prise — 160 positions from real games.', 'bP')

# =============================================================================================
chapter('safety-check', 'The safety check', 'A four-step routine before every move. This chapter is the one to turn into a habit.', 20)

h2('The words for it')
table(['Term', 'Definition (Wikipedia, Glossary of chess)'], [
    ['hanging', verbatim(W_GL, 'Unprotected and exposed to capture. A hanging piece may also be said to be en prise.')],
    ['en prise', verbatim(W_GL, 'En prise describes a piece or pawn exposed to a material-winning capture by the opponent. This is either a hanging piece, an undefended pawn, a piece attacked by a less valuable attacker, or a piece or pawn defended insufficiently.')],
    ['loose piece', verbatim(W_GL, 'A piece vulnerable to opponent attacks because it is undefended and cannot easily be withdrawn or supported.')],
    ['forcing move', verbatim(W_GL, 'A move that presents a threat and limits the opponent\'s responses.')],
    ['luft', verbatim(W_GL, 'Space made for a castled king to give it a flight square to prevent a back-rank mate. Usually luft is made by moving a pawn on the second rank in front of the king.')],
], cites=[W_GL])

h2('The routine')
points([
    ('<b>1. What does the opponent\'s last move do?</b> All of it — what it attacks, what it stops defending, what it opens. Heisman\'s first question after every opponent move is reported as: what are <i>all</i> the things that move does?', ['heisman', W_BL]),
    ('<b>2. Your candidates: checks, captures, threats.</b> "In particular, checks, captures, and threats need to be considered at each move." Look at your forcing moves first, then at quiet ones.', [W_BL, W_CM, 'hertan']),
    ('<b>3. Is it safe?</b> For the move you want to play, list the opponent\'s checks, captures and threats <i>after</i> it. Heisman calls skipping this step "Hope Chess": moving, and only then finding out whether you can cope with the reply. His book <i>Is Your Move Safe?</i> is built entirely on this question.', ['heisman', W_BL]),
    ('<b>4. The last look.</b> Decide — then, before your hand moves, look once more with a beginner\'s eyes: is there a mate in one, is anything simply hanging? In Kotov\'s day you wrote the move down first, which the rules no longer allow.', [W_BL, 'kotov-tlg']),
], title='Four questions, every move')
quote(W_BL, 'One technique formerly recommended to avoid blunders', 'before being written down.')
quote(W_DG, 'Four stages in the task of choosing the next move were noted.', 'results of the investigation were valid.')
note('Step 4 is the "proof phase" de Groot observed in strong players. Online there is no scoresheet, so the equivalent is a fixed pause with your hand off the mouse. '
     'In the Sparring room, the blunder alarm does this check for you after the fact — use it to find out how often you skip it.')

h2('Loose pieces drop off')
points([
    ('Grandmaster John Nunn\'s reminder, as reported from <i>Secrets of Practical Chess</i>: <b>LPDO — "Loose Pieces Drop Off."</b> Undefended pieces are what tactics feed on. Keep yours protected; notice the opponent\'s.', ['nunn-spc', W_GL]),
    ('The same idea from a different direction: GM Lars Bo Hansen\'s first rule for playing when short of time is "to ensure that pieces remain protected".', [W_TT]),
    ('IM Jeremy Silman\'s habit for a player who keeps hanging things, as reported: defend any piece or pawn that has gone beyond your third rank unless you are certain it cannot be exploited.', ['silman-hanging']),
])
drill('#/safety/loose', 'Drill: find the loose pieces', 'Click every undefended piece on the board.', 'bP')

h2('Before you move a piece, ask what it was guarding')
solve('8/pp2R2p/3BBkb1/3P1p2/7p/8/PP1rr2P/5R1K w - - 0 32', 'Bb4 Rxh2+ Kg1 Rdg2#', lead=True, src=W_BL,
      title='Chigorin – Steinitz, World Championship 1892, game 23', cap='White is a piece up and needs only to hold still.',
      prompt='Black to move after 32.Bb4. Punish it.',
      explain='his bishop is forced to stay on d6 to protect both the rook on e7 and the pawn on h2.')
solve('5rnr/1p4k1/p1pp3p/5qp1/3P4/5N1P/PPP1QPP1/R1B3K1 w - - 0 23', 'Qe7+ Nxe7', lead=True, src=W_BL,
      title='Bacrot – Inarkiev, Baku 2008', cap='"Is it safe?" applies to checks as well.', prompt='Black to move after 23.Qe7+.',
      explain='Both players calmly wrote down the move. Bacrot then realized that his queen was under attack by the black knight and resigned.')

h2('The back rank')
quote(W_BR, 'In chess, a back-rank checkmate (also known as a corridor mate)', 'on the second rank.')
solve('r1r3k1/p4ppp/1pb5/q7/2Q5/1P1R4/P1B2PPP/3R1K2 w - - 0 1', 'Qxc6 Rxc6 Rd8+ Rxd8 Rxd8#', src=W_BR, check=False,
      title='A piece for nothing', prompt='White to move. The bishop on c6 is defended — or is it?',
      explain='ed: the rook on c8 cannot leave the back rank. A weak back rank turns defended pieces into loose ones.')
solve('8/7R/2r5/8/P3n3/R7/3nk1PP/6K1 w - - 0 39', 'Ra1 Nf3+ gxf3 Rg6+ Kh1 Nf2#', lead=True, src=W_BL,
      title='Korchnoi – Karpov, World Championship 1978, game 17', cap='Time trouble and no luft.',
      prompt='Black to move after 39.Ra1. Find the mate.',
      explain='Karpov, playing Black, is threatening a back-rank mate with 39...Rc1#. Korchnoi could have prevented this by moving his g-pawn')
drill('#/safety', 'Drill: Safe or blunder?', 'A move is proposed. Decide before you would play it — then prove it.', 'bP')
drill('#/puzzles/backrank', 'Back-rank puzzles', '', 'wR')

# =============================================================================================
chapter('counting', 'Counting: is the capture safe?', 'Count the attackers, count the defenders, compare their values — and four ways the sum goes wrong.', 25)
# The positions of this chapter were made for this site and checked with Stockfish.
line('4r1k1/1ppb1ppp/p1n5/4p3/8/1P3N2/PBP2PPP/4R1K1 w - - 0 1', '1. Nxe5 {ed: A pawn for White.} Nxe5 2. Bxe5 {ed: A knight each. If Black goes on with 2...Rxe5, 3.Rxe5 costs him a rook for a bishop, so he stops here, a pawn down.}',
     title='Three attackers, two defenders', intro='ed: White to move wants to take the pawn on e5. Count the attackers and the defenders before you play through it.')
diagram('4r1k1/1pp2ppp/p1nb4/4p3/8/1P3N2/PBP2PPP/4R1K1 w - - 0 1', title='The bishop on d6 makes three', arrows='Rd6e5',
        text='ed: The same position with the black bishop on d6. Is 1.Nxe5 still good?')
line('5rk1/p1b2ppp/2p2n2/3p4/8/1BN5/PPP2PPP/3R2K1 w - - 0 1', '1. Nxd5 cxd5 2. Bxd5 Nxd5 3. Rxd5 {ed: White has given a knight and a bishop, six points, for two pawns and a knight, five points.}',
     title='Three against two, and still wrong', intro='ed: The pawn on d5 is attacked by knight, bishop and rook. It is defended by the pawn on c6 and the knight on f6.')
solve('r4rk1/pp3ppp/5n2/3b2B1/8/8/PP2BPPP/2RR2K1 w - - 0 1', 'Bxf6 gxf6 Rxd5', title='1. Take the defender',
      prompt='White to move. The bishop on d5 is attacked once and defended once. Win a piece.', explain='ed:The knight on f6 was the only defender. White takes it first, and whatever Black does he comes out a piece ahead.')
solve('4r1k1/p4ppp/1pn5/8/1P1b4/7P/P4PP1/2NR1BK1 w - - 0 1', 'b5', title='2. Chase the defender away',
      prompt='White to move. The knight on c6 defends the bishop on d4. Win a piece.', explain='ed:The pawn attacks the knight. If the knight moves, the rook takes the bishop; if the bishop moves, the pawn takes the knight.')
solve('3q2k1/1p3ppp/pn6/8/8/1Q6/PP3PPP/4R1K1 w - - 0 1', 'Qxb6 Qxb6 Re8#', title='3. The defender has a second job',
      prompt='White to move. The queen on d8 defends the knight on b6. Take it anyway.', explain='ed:The black queen also has to guard e8. She cannot do both.')
solve('r3k2r/pp3ppp/4p3/3n4/8/2N5/PP3PPP/R3R1K1 w kq - 0 1', 'Nxd5', title='4. The defender is pinned',
      prompt='White to move. The pawn on e6 defends the knight on d5. Does it really?', explain='ed:The pawn is pinned to the king by the rook on e1, so it may not take back. White wins a knight for nothing.')
points([
    ('Dan Heisman is reported to rank counting as the second level of tactics — after simple hanging pieces and before forks and pins — and to say that players under about 1400 lose many games to it.', ['heisman']),
    ('A piece attacked by a less valuable attacker is en prise even when it is defended.', [W_GL]),
])
drill('#/safety/count', 'Drill: checks & captures', 'Count every forcing move in the position.', 'bP')
drill('#/puzzles/removedefender', 'Puzzles: capture the defender', '', 'wN')

# =============================================================================================
chapter('time-management', 'Time in a 10-minute game', 'Ten minutes is enough to check every move. Spend it on the check.', 12)

quote(W_TT, 'In chess played with a time control, time trouble', 'poor time management in time pressure.')
note('Ten minutes over a 30-move game is 20 seconds a move. A four-question safety check takes less than that.')
points([
    ('The goal, as reported from Heisman: use <i>almost all</i> of your time by the end of the game. Moving too fast and moving too slowly are both errors.', ['heisman']),
    ('Spend unevenly: quick, principled moves when nothing is happening; real time when pieces are in contact or the king is in danger. Reported in almost the same terms from Heisman (decide non-critical moves quickly and critical ones slowly) and from GM Avetik Grigoryan\'s clock-as-budget method.', ['heisman', 'grigoryan']),
    ('In simple positions, "spending large amounts of time in simple positions on non-forcing matters is often excessive."', [W_TT]),
    ('Think on the opponent\'s time: "work out a provisional response to each of the opponent\'s moves on the opponent\'s time."', [W_TT]),
    ('If you do run short: "ensure that pieces remain protected, avoid unnecessary pawn moves, and avoid analyzing unnecessary tactics."', [W_TT]),
    ('When the <i>opponent</i> is short of time, do not start rushing yourself — least of all when you are winning: the barrage technique "is inadvisable in a winning position where a player should focus on winning on the board."', [W_TT]),
])
h2('The long think that ends in a blunder')
quote(W_KO, 'he described a situation when a player thinks very hard', 'often a blunder.', loc='"Kotov syndrome"')
points([
    ('Heisman\'s remedy is a pair of "triggers" for when to stop thinking: you have found a move that cannot be bettered, or you have used a reasonable amount of time for this move — and then you play the best move you have found so far.', ['heisman']),
])
h2('A budget for 10 minutes, no increment')
note('This arithmetic is mine, built on what Heisman\'s glossary calls Botvinnik\'s rule (about 20% of your time for the first 15 moves of a normal opening): '
     '<b>moves 1–15:</b> about 2 minutes in total — known moves, principles, 5–10 seconds each. '
     '<b>Middlegame:</b> about 5–6 minutes — this is where your games are decided; allow yourself 20–40 seconds when pieces are in contact, and two or three longer thinks. '
     '<b>Keep 2 minutes</b> in reserve for the ending, because 10+0 has no increment. '
     'If you finish a game with more than three minutes left and you lost, the review question is simply: on which moves should that time have gone?')
drill('#/spar', 'Practise with the clock and the blunder alarm', 'Sparring room: 10 minutes each.', 'bN')
