#!/usr/bin/env python3
"""Build data/calc.json for the Calculation Trainer: real positions, analysed with Stockfish ahead of time
so the browser can score any move the player tries without waiting for the engine.

    python3 tools/build_calc.py path/to/stockfish-19-lite-single.js     (engine runs under node)

Positions come from the Lichess puzzle database (data/puzzles.json, CC0) and from your own games
(data/coach.json, your blunders as analysed by Šah trener).

  blind  a position and the engine's main line (12 half-moves) from it, to be visualised without moving pieces
  tact   tactical puzzles: every legal move scored at each step of the main line (your move, the best reply,
         your next move), so equally good alternatives are accepted
  resp   a position, a candidate move, and every reply to it scored: "what is the opponent's strongest answer?"
  eff    a position with every legal move scored and the best reply to each: choose up to three candidates,
         find the reply to each, judge the result, decide when to stop

Scores are centipawns from the point of view of the side to move; mate is ±(10000 - 10·plies).
"""
import json, os, random, sys, time
from pathlib import Path

import chess, chess.engine

ROOT = Path(__file__).resolve().parent.parent
random.seed(1300)
ENG = chess.engine.SimpleEngine.popen_uci(['node', sys.argv[1]])
PZ = json.loads((ROOT / 'data' / 'puzzles.json').read_text())
COACH = json.loads((ROOT / 'data' / 'coach.json').read_text()) if (ROOT / 'data' / 'coach.json').exists() else {'puzzles': []}
VAL = {chess.PAWN: 1, chess.KNIGHT: 3, chess.BISHOP: 3, chess.ROOK: 5, chess.QUEEN: 9, chess.KING: 0}


def cp(score):
    s = score.relative
    if s.is_mate():
        m = s.mate()
        return 10000 - 10 * m if m > 0 else -10000 - 10 * m
    return s.score()


def all_moves(b, depth=10):
    """{uci: [cp, pv...]} for every legal move, cp for the side to move."""
    n = b.legal_moves.count()
    if n == 0:
        return {}
    out = {}
    for info in ENG.analyse(b, chess.engine.Limit(depth=depth), multipv=n):
        pv = info.get('pv') or []
        if pv:
            out[pv[0].uci()] = [cp(info['score'])] + [m.uci() for m in pv[1:7]]
    return out


def best(ms):
    return max(ms, key=lambda u: ms[u][0])


def theme_of(t):
    for k in ('mateIn1', 'mateIn2', 'mateIn3', 'backRankMate', 'smotheredMate', 'fork', 'pin', 'skewer', 'discoveredAttack',
              'doubleCheck', 'deflection', 'capturingDefender', 'intermezzo', 'sacrifice', 'defensiveMove', 'trappedPiece',
              'hangingPiece', 'attraction', 'clearance', 'quietMove', 'exposedKing', 'kingsideAttack', 'promotion'):
        if k in t:
            return k
    return 'tactic'


ALL = {}
for cat, lst in PZ['puzzles'].items():
    for p in lst:
        ALL[p[0]] = p
pool = list(ALL.values())
random.shuffle(pool)
by_rating = sorted(pool, key=lambda p: p[3])


def spread(lst, n):
    """n items spread evenly over the list (which is sorted by rating)."""
    if len(lst) <= n:
        return lst
    step = len(lst) / n
    return [lst[int(i * step)] for i in range(n)]


def after_lead(p):
    b = chess.Board(p[1])
    b.push_uci(p[2].split()[0])
    return b


t0 = time.time()
out = dict(source='Lichess puzzle database (CC0) and your own games (Šah trener); analysed with Stockfish 19 lite', blind=[], tact=[], resp=[], eff=[])

# ---------------------------------------------------------------- blind: 12 half-moves of the main line
for p in spread([p for p in by_rating if p[3] <= 2000], 420):
    b = after_lead(p)
    pv = ENG.analyse(b, chess.engine.Limit(depth=13)).get('pv') or []
    c = b.copy()
    line = []
    for m in pv[:12]:
        if m not in c.legal_moves:
            break
        line.append(m.uci())
        c.push(m)
    if len(line) >= 8:
        out['blind'].append(dict(id=p[0], fen=b.fen(), line=line, r=p[3]))
print('blind', len(out['blind']), round(time.time() - t0), 's', flush=True)

# ---------------------------------------------------------------- tact: puzzles with at least 3 half-moves after the lead
tact_pool = [p for p in by_rating if len(p[2].split()) >= 4]
for p in spread(tact_pool, 480):
    sol = p[2].split()
    b = after_lead(p)
    steps = []
    for u in sol[1:4]:
        steps.append(all_moves(b))
        b.push_uci(u)
    out['tact'].append(dict(id=p[0], fen=after_lead(p).fen(), line=sol[1:4], full=sol[1:], steps=steps, r=p[3], theme=theme_of(p[4]), themes=p[4]))
print('tact', len(out['tact']), round(time.time() - t0), 's', flush=True)

# ---------------------------------------------------------------- resp: the opponent's strongest answer
for p in spread(by_rating, 300):
    b = chess.Board(p[1])
    lead = p[2].split()[0]
    b.push_uci(lead)
    out['resp'].append(dict(id=p[0], fen=p[1], cand=lead, replies=all_moves(b), r=p[3], theme=theme_of(p[4]), src='lichess'))
for q in COACH['puzzles'][-160:]:
    b = chess.Board(q['fen'])
    b.push_uci(q['playedUci'])
    rep = all_moves(b)
    if not rep:
        continue
    out['resp'].append(dict(id='g:' + q['id'], fen=q['fen'], cand=q['playedUci'], replies=rep, r=1100, theme=q['motif'], src='yours',
                            game=q['game']))
print('resp', len(out['resp']), round(time.time() - t0), 's', flush=True)


# ---------------------------------------------------------------- eff: candidates, replies, judgement, stopping
def kind(ms):
    v = sorted((x[0] for x in ms.values()), reverse=True)
    if len(v) >= 2 and v[0] - v[1] >= 150:
        return 'clear'
    if len(v) >= 3 and v[0] - v[2] <= 60:
        return 'several'
    return 'normal'


def tempting(b, ms):
    """A capture or check that loses at least 2 pawns compared with the best move: the move that looks good."""
    top = ms[best(ms)][0]
    bad = []
    for u, v in ms.items():
        m = chess.Move.from_uci(u)
        if top - v[0] >= 200 and (b.is_capture(m) or b.gives_check(m)):
            gain = VAL[b.piece_at(m.to_square).piece_type] if b.piece_at(m.to_square) else (0.5 if b.gives_check(m) else 0)
            bad.append((gain, u))
    return max(bad)[1] if bad else None


for p in spread([p for p in by_rating if p[3] <= 2100], 220):
    b = after_lead(p)
    ms = all_moves(b, 11)
    if len(ms) < 4:
        continue
    out['eff'].append(dict(id=p[0], fen=b.fen(), moves=ms, kind=kind(ms), tempt=tempting(b, ms), r=p[3], theme=theme_of(p[4]), src='lichess'))
for q in COACH['puzzles'][-120:]:
    b = chess.Board(q['fen'])
    ms = all_moves(b, 11)
    if len(ms) < 4 or q['playedUci'] not in ms:
        continue
    out['eff'].append(dict(id='g:' + q['id'], fen=q['fen'], moves=ms, kind='trap', tempt=q['playedUci'], r=1150, theme=q['motif'], src='yours',
                           game=q['game']))
print('eff', len(out['eff']), round(time.time() - t0), 's', flush=True)
ENG.quit()
(ROOT / 'data' / 'calc.json').write_text(json.dumps(out, separators=(',', ':')))
print('wrote data/calc.json', round((ROOT / 'data' / 'calc.json').stat().st_size / 1e6, 1), 'MB')
