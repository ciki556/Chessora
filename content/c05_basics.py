"""Part: Starting from zero. The rules, reading moves, first captures and a first game plan.
Fully read: Edward Lasker (Chess Strategy, Part I, ch. I "Rules of the Game"), Capablanca, Wikipedia. The text is in content/prose/."""
from booklib import *
from c00_sources import wp

W_RULES, W_ALG, W_CAS, W_EP, W_CHK, W_FOOL, W_SM = wp('Rules of chess'), wp('Algebraic notation (chess)'), wp('Castling'), wp('En passant'), wp('Check (chess)'), wp("Fool's mate"), wp("Scholar's mate")
wp('Chess piece relative value'), wp('Stalemate'), wp('Checkmate'), wp('Chess opening')

part('basics', 'Starting from zero', 'New to chess, or not sure about a rule? Six short chapters that take you to your first real game.')

chapter('board-and-pieces', 'The board and the pieces', 'How the board is set up, how each piece moves, and how it captures.', 12)
solve('6k1/3b1ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'Rxd7', title='The rook captures', src=W_RULES, prompt='White to move. Which black piece can the rook take?', explain='ed:The rook moves along the open file until it meets the bishop, and takes its place. Nothing protects the bishop, so it is won for free.')
solve('6k1/1r3ppp/8/8/8/6P1/5PBP/6K1 w - - 0 1', 'Bxb7', title='The bishop captures', src=W_RULES, prompt='White to move. Follow the bishop\'s long diagonal.', explain='ed:From g2 the bishop sees every square to b7. The rook there has no protection.')
solve('6k1/5ppp/8/4q3/8/5N2/5PPP/6K1 w - - 0 1', 'Nxe5', title='The knight captures', src=W_RULES, prompt='White to move. Which piece can the knight reach?', explain='ed:Two squares up the board and one to the side: f3 to e5. The queen is gone.')
solve('6k1/5ppp/8/3r1b2/4P3/8/5PPP/6K1 w - - 0 1', 'exd5', title='The pawn captures', src=W_RULES, prompt='White to move. The pawn can take two pieces. Take the more valuable one.', explain='ed:A pawn captures one square diagonally forward, to either side. The rook is worth more than the bishop.')

chapter('special-moves', 'Three special moves', 'Castling, en passant and promotion: the moves that surprise every beginner once.', 10)
line(chess.STARTING_FEN, '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. O-O {ed: The king goes two squares towards the rook, and the rook lands on the other side of it.} Nf6', title='Castling in a real game', src=W_CAS)
line('4k3/8/8/8/1p6/8/P7/4K3 w - - 0 1', '1. a4 {ed: The pawn advances two squares and lands next to the black pawn.} bxa3 {ed: Black takes it as if it had moved only one square. The white pawn on a4 disappears.}', title='En passant, step by step', src=W_EP)
solve('8/P7/6k1/8/8/8/6K1/8 w - - 0 1', 'a8=Q', title='Promote the pawn', src=W_RULES, prompt='White to move. Take the last step and choose the strongest piece.', explain='ed:The pawn reaches the eighth rank and becomes a queen.')

chapter('check-mate-draw', 'Check, checkmate and draws', 'How a game is won, the three ways out of check, and the ways a game ends without a winner.', 12)
solve('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'Rd8#', title='Mate in one: the rook', src=W_RULES, prompt='White to move. Give a check that has no answer.', explain='ed:The rook attacks the king along the last rank, and Black\'s own pawns take away every square in front of it.')
solve('7k/8/5K2/8/8/8/8/6Q1 w - - 0 1', 'Qg7#', title='Mate in one: king and queen together', src=W_RULES, prompt='White to move. The king protects the queen.', explain='ed:The queen stands next to the king and cannot be taken, because the white king protects her.')
line(chess.STARTING_FEN, '1. f3 e5 2. g4 Qh4# {ed: The white king is attacked along the diagonal. No piece can stand in between, nothing can take the queen, and the king has no free square.}', title='The fastest checkmate', src=W_FOOL, orient='black')

chapter('reading-moves', 'Reading and writing moves', 'Every square has a name and every move has a short code. Ten minutes here opens the rest of the book.', 10)
line(chess.STARTING_FEN, '1. e4 {ed: A pawn move: only the square is written.} e5 2. Bc4 {ed: B for bishop, then the square it goes to.} Nc6 {ed: N for knight, because K is the king.} 3. Qh5 Nf6 {ed: A mistake: it leaves f7 alone.} 4. Qxf7# {ed: x for a capture, # for checkmate.}', title='Read a whole game', src=W_ALG)
drill('#/vision', 'Practise the names of the squares', 'Short sprints: find the square, name its colour.', 'wN')

chapter('first-captures', 'What to take and what to leave', 'The value of the pieces, protected and unprotected, and the one question to ask before every capture.', 12)
solve('6k1/5ppp/4p3/3p4/n7/8/5PPP/3Q2K1 w - - 0 1', 'Qxa4', title='One is free, one is protected', src='edl', prompt='White to move. The queen can take the pawn on d5 or the knight on a4. Which one is safe?', explain='ed:Nothing protects the knight. The pawn on d5 is protected by the pawn on e6, so taking it would cost the queen.')
solve('6k1/5ppp/1b6/8/3r4/4P3/5PPP/3Q2K1 w - - 0 1', 'exd4', title='Take with the right piece', src='edl', prompt='White to move. Two of your pieces can take the rook, and the bishop on b6 protects it. Which one should take?', explain='ed:If the bishop takes back, you lose a pawn for a rook. Taking with the queen would cost the queen.')
drill('#/puzzles/hanging', 'Puzzles: take the free piece', '', 'wQ')
drill('#/safety/safe', 'Safe or blunder?', 'Decide whether a move loses something.', 'wP')

chapter('first-game', 'A plan for your first games', 'What to do with the first moves, what to ask before each move, and what to do after the game.', 10)
line(chess.STARTING_FEN, '1. e4 {ed: Opens lines for the queen and a bishop.} e5 2. Nf3 {ed: Develops a knight and attacks the pawn on e5.} Nc6 3. Bc4 {ed: The bishop comes out.} Bc5 4. O-O {ed: The king is safer in the corner and the rook joins in.} Nf6 5. d3 {ed: Protects e4 and opens the way for the other bishop.} d6 6. Nc3 {ed: The last knight comes out.} O-O', title='A sound first six moves', src='cap')
line(chess.STARTING_FEN, '1. e4 e5 2. Bc4 Nc6 3. Qh5 g6 {ed: The attacked pawn on f7 is covered, and the queen has to move again.} 4. Qf3 Nf6 {ed: Another developing move that blocks the queen\'s way to f7.}', title='Do not fall for the four-move mate', src=W_SM, orient='black')
drill('#/spar/free-white', 'Play a game against the bot', 'Choose the easiest level and switch on the blunder alarm.', 'wK')
drill('#/puzzles/mate1', 'Puzzles: mate in one', '', 'bK')
