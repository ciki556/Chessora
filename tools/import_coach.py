#!/usr/bin/env python3
"""Import your own games' Stockfish analysis from the Šah trener folder into data/coach.json.

    python3 tools/import_coach.py "/path/to/Sah trener 2"

Šah trener (your chess.com coach) has already analysed every game move by move: the win chance before
and after each of your moves, Stockfish's best move and line, the opponent's punishing reply, the clock.
This script reads that analysis (data/analyzed.json + data/live_analyzed.json + data/games.json there),
uses Šah trener's own motif detector (explain.py) to label each mistake, and writes:

  puzzles   every blunder of yours (win chance fell by 20+ points from a position that was not already
            lost), to solve again on the "My Mistakes" page with spaced repetition
  repeated  opening positions you reached two or more times and played the same bad move each time
  patterns  error types per 10-game window, the one motif to fix next, and habit numbers
            (rapid vs blitz, after a loss, first game of a session, resignations, fast moves, errors while winning)

Run it again after Šah trener has analysed new games. Needs: pip install chess
"""
import collections, datetime as dt, io, json, os, sys

import chess, chess.pgn

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COACH = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else None
if not COACH or not os.path.exists(os.path.join(COACH, 'data', 'analyzed.json')):
    sys.exit('usage: python3 tools/import_coach.py "/path/to/Sah trener"  (the folder with data/analyzed.json)')
sys.path.insert(0, COACH)
import chess_coach as cc  # noqa: E402  (Šah trener's own modules: motif detector and opening classifier)
import explain as ex  # noqa: E402
import openings as cop  # noqa: E402

sys.path.insert(0, os.path.join(ROOT, 'content'))
from c80_lines import OPENINGS  # noqa: E402

ME = {n.lower() for n in cc.ME}
DRAWS = {'agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient'}
FAST, SLOW = 5, 20            # seconds: a fast move / a move you thought about
SESSION_GAP = 1800            # a pause this long (s) starts a new playing session
TACTICAL = ['moved_into', 'ignored_threat', 'removed_guard', 'left_hanging', 'missed_capture',
            'missed_tactic', 'allowed_mate', 'missed_mate', 'king_attack', 'punished']


def load(name):
    p = os.path.join(COACH, 'data', name)
    return json.load(open(p)) if os.path.exists(p) else {}


def res3(r):
    return 'W' if r == 'win' else 'D' if r in DRAWS else 'L'


def match(sans, pat):
    toks = pat.split()
    return len(sans) >= len(toks) and all(t == '*' or t == s for t, s in zip(toks, sans))


def my_opening(sans):
    """The opening of this site's Openings part that the game started with (longest matching pattern)."""
    best = None
    for o in OPENINGS:
        for p in o.get('games', []):
            if match(sans, p) and (best is None or len(p.split()) > best[0]):
                best = (len(p.split()), o['id'])
    return best[1] if best else None


# ------------------------------------------------------------------ games
analyzed = dict(load('live_analyzed.json'))
analyzed.update(load('analyzed.json'))
raw = {g['url']: g for g in load('games.json') or []}
games = []
for url, g in analyzed.items():
    r = raw.get(url)
    if not r or not g.get('moves'):
        continue
    pgn = chess.pgn.read_game(io.StringIO(r['pgn']))
    b, sans = pgn.board(), []
    for mv in list(pgn.mainline_moves())[:16]:
        sans.append(b.san(mv))
        b.push(mv)
    g = dict(g, sans=sans, op=cop.classify(sans, g['color']), mine=my_opening(sans))
    cc.add_spent(g)
    games.append(g)
games.sort(key=lambda g: g['end_time'] or 0)


def to_ply(m, k):
    b = chess.Board(m['fen'])
    best = b.parse_san(m['best']) if m.get('best') else None
    return {'k': k, 'fen': m['fen'], 'san': m['san'], 'uci': b.parse_san(m['san']).uci(), 'move_no': m['move_no'],
            'best_uci': best.uci() if best else None, 'best_san': m.get('best'), 'best_line': m.get('best_line', ''),
            'refutation': {'line': m.get('opp_punish', '')}, 'cp_before': m['cp_before'], 'cp_after': m['cp_after'],
            'drop': m['drop'], 'win_before': m['win_before'], 'win_after': m['win_after'], 'clock': m.get('clock'),
            'best_check': m.get('best_gives_check'), 'best_capture': m.get('best_is_capture')}


MOTIF = {}
for g in games:
    for i, m in enumerate(g['moves']):
        if m['class'] in ('blunder', 'mistake') and m.get('best') and m['best'] != m['san']:
            try:
                mo = ex.explain(to_ply(m, i), g['color'], g['op'])['motifs']
            except Exception:
                mo = []
            MOTIF[(g['url'], i)] = mo[0]['key'] if mo else 'positional'


def ref(g):
    return dict(url=g['url'], opp=g['opp_name'], oppRating=g['opp_rating'], color=g['color'][0],
                date=dt.date.fromtimestamp(g['end_time']).isoformat(), tc=g['time_class'], res=res3(g['result']))


def uci(fen, san):
    return chess.Board(fen).parse_san(san).uci()


# ------------------------------------------------------------------ puzzles: your blunders
puzzles = []
for g in games:
    for i, m in enumerate(g['moves']):
        if m['class'] == 'blunder' and m['win_before'] >= 25 and m.get('best') and m['best'] != m['san']:
            puzzles.append(dict(id=f"{g['url'].rsplit('/', 1)[-1]}:{i}", fen=m['fen'], moveNo=m['move_no'],
                                best=m['best'], bestUci=uci(m['fen'], m['best']), played=m['san'], playedUci=uci(m['fen'], m['san']),
                                line=m.get('best_line', ''), punish=m.get('opp_punish', ''), winBefore=m['win_before'],
                                winAfter=m['win_after'], phase=m.get('phase'), spent=m.get('spent'),
                                motif=MOTIF.get((g['url'], i), 'positional'), opening=g['mine'], game=ref(g)))

# ------------------------------------------------------------------ repeated opening mistakes
pos = collections.defaultdict(list)
for g in games:
    for m in g['moves']:
        if m['move_no'] <= 14 and m.get('best'):
            pos[' '.join(m['fen'].split()[:4])].append((g, m))
repeated = []
for lst in pos.values():
    by = collections.defaultdict(list)
    for g, m in lst:
        by[m['san']].append((g, m))
    for san, ms in by.items():
        avg = sum(m['drop'] for _, m in ms) / len(ms)
        best = collections.Counter(m['best'] for _, m in ms).most_common(1)[0][0]
        if len(ms) >= 2 and avg >= 5 and best != san:
            g0, m0 = ms[-1]
            repeated.append(dict(id='r:' + ' '.join(m0['fen'].split()[:4]), fen=m0['fen'], moveNo=m0['move_no'], played=san,
                                 playedUci=uci(m0['fen'], san), best=best, bestUci=uci(m0['fen'], best),
                                 line=m0.get('best_line', ''), punish=m0.get('opp_punish', ''), count=len(ms), reached=len(lst),
                                 drop=round(avg, 1), winBefore=m0['win_before'], opening=g0['mine'], color=g0['color'][0],
                                 games=[ref(g) for g, _ in ms[-4:]]))
repeated.sort(key=lambda x: -x['count'] * x['drop'])


# ------------------------------------------------------------------ patterns
def motif_counts(gs):
    c = collections.Counter()
    for g in gs:
        for i in range(len(g['moves'])):
            k = MOTIF.get((g['url'], i))
            if k:
                c[k] += 1
    return c


wins, end = [], len(games)
while end > 0 and len(wins) < 8:
    wins.append(games[max(0, end - 10):end])
    end -= 10
wins.reverse()
rows = [motif_counts(w) for w in wins]
total = sum(rows, collections.Counter())
trend = dict(labels=[dt.date.fromtimestamp(w[-1]['end_time']).isoformat() for w in wins], sizes=[len(w) for w in wins],
             rows=[dict(key=k, counts=[r[k] for r in rows]) for k, _ in total.most_common(7)])

last30 = games[-30:]
c30 = motif_counts(last30)
tact = [(c30[k], k) for k in TACTICAL if c30[k]]
focus = None
if tact:
    n, key = max(tact)
    per10 = n / len(last30) * 10
    ids = [p['id'] for p in puzzles if p['motif'] == key][-6:]
    focus = dict(key=key, count=n, games=len(last30), per10=round(per10, 1), target=max(0, int(per10 * 2 / 3)), puzzles=ids)


def pct(a, b):
    return round(100 * a / b) if b else 0


rawg = sorted(raw.values(), key=lambda g: g.get('end_time', 0))[-60:]
an = games[-60:]


def raw_res(g):
    me_white = g['white']['username'].lower() in ME
    return res3((g['white'] if me_white else g['black'])['result'])


sessions, cur = [], []
for g in rawg:
    if cur and g['end_time'] - cur[-1]['end_time'] >= SESSION_GAP:
        sessions.append(cur)
        cur = []
    cur.append(g)
if cur:
    sessions.append(cur)
habits = {}
by = collections.defaultdict(lambda: [0, 0])
for g in rawg:
    by[g['time_class']][0] += raw_res(g) == 'W'
    by[g['time_class']][1] += 1
habits['tempo'] = dict(rapid=by['rapid'], blitz=by['blitz'])
aft = collections.Counter()
first, later = [0, 0], [0, 0]
for s in sessions:
    for i, g in enumerate(s):
        t = first if i == 0 else later
        t[0] += raw_res(g) == 'W'
        t[1] += 1
        if i:
            aft[(raw_res(s[i - 1]), raw_res(g))] += 1
al = sum(aft[('L', x)] for x in 'WDL')
aw = sum(aft[('W', x)] for x in 'WDL')
habits['tilt'] = dict(afterLoss=al, lostAfterLoss=aft[('L', 'L')], afterWin=aw, lostAfterWin=aft[('W', 'L')])
habits['first'] = dict(first=first, later=later)
res = [g for g in an if g['result'] == 'resigned' and g['moves']]
habits['resign'] = dict(resigned=len(res), losses=sum(res3(g['result']) == 'L' for g in an),
                        early=sum(g['moves'][-1]['win_after'] >= 30 for g in res))
f, s_, allm, bad, fast_bad = [0, 0], [0, 0], [0, 0], 0, 0
for g in an:
    if g['time_class'] not in ('rapid', 'blitz'):
        continue
    for m in g['moves']:
        sp = m.get('spent')
        if sp is None or m['move_no'] <= 6:
            continue
        isbad = m['class'] in ('blunder', 'mistake')
        allm[0] += isbad
        allm[1] += 1
        if isbad:
            bad += 1
            fast_bad += sp < FAST
        if sp < FAST:
            f[0] += isbad
            f[1] += 1
        elif sp >= SLOW:
            s_[0] += isbad
            s_[1] += 1
r1 = lambda x: round(100 * x[0] / x[1], 1) if x[1] else None
habits['speed'] = dict(fast=FAST, slow=SLOW, fastRate=r1(f), slowRate=r1(s_), allRate=r1(allm), bad=bad, fastBad=fast_bad)
badm = [m for g in an for m in g['moves'] if m['class'] in ('blunder', 'mistake')]
habits['winning'] = dict(bad=len(badm), whileWinning=sum(m['win_before'] > 70 for m in badm))
habits['games'] = len(rawg)

out = dict(asOf=dt.date.fromtimestamp(games[-1]['end_time']).isoformat() if games else None, games=len(games),
           source='Šah trener (your own coach): Stockfish analysis of every move of your chess.com games',
           puzzles=puzzles, repeated=repeated, trend=trend, focus=focus, habits=habits,
           motifTotals=dict(motif_counts(games)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import anon  # noqa: E402  (data/coach.json is public: no opponents, links or game numbers)
json.dump(anon.coach(out), open(os.path.join(ROOT, 'data', 'coach.json'), 'w'), separators=(',', ':'))
print(f"wrote data/coach.json: {len(games)} games, {len(puzzles)} blunder puzzles, {len(repeated)} repeated opening mistakes")
print('motifs:', dict(collections.Counter(p['motif'] for p in puzzles).most_common()))
print('focus:', focus and focus['key'], focus and focus['per10'])
