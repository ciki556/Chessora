#!/usr/bin/env python3
"""Add puzzles rated above 1900 to data/puzzles.json, so stronger players do not run out of positions.

    python tools/add_hard_puzzles.py lichess_db_puzzle.csv.zst

Source: the Lichess puzzle database (https://database.lichess.org/#puzzles, CC0). Existing puzzles stay as they are;
running it again changes nothing. Needs: pip install "chess<1.12" zstandard
"""
import collections, io, json, os, random, sys
import chess, zstandard

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILE = os.path.join(ROOT, 'data', 'puzzles.json')
BANDS = [(1900, 2100), (2100, 2300), (2300, 2500), (2500, 3200)]
PER_BAND = 12
THEMES = {
    'hanging': 'hangingPiece', 'trapped': 'trappedPiece', 'defensive': 'defensiveMove', 'mate2': 'mateIn2', 'mate3': 'mateIn3',
    'backrank': 'backRankMate', 'smothered': 'smotheredMate', 'fork': 'fork', 'pin': 'pin', 'skewer': 'skewer', 'discovered': 'discoveredAttack',
    'doublecheck': 'doubleCheck', 'removedefender': 'capturingDefender', 'deflection': 'deflection', 'intermezzo': 'intermezzo',
    'f2f7': 'attackingF2F7', 'exposedking': 'exposedKing', 'sacrifice': 'sacrifice', 'pawnend': 'pawnEndgame', 'rookend': 'rookEndgame',
    'queenend': 'queenEndgame', 'bishopend': 'bishopEndgame', 'knightend': 'knightEndgame', 'promotion': 'promotion', 'zugzwang': 'zugzwang',
    'long': 'long', 'verylong': 'veryLong', 'quiet': 'quietMove',
}
BY_THEME = {t: c for c, t in THEMES.items()}
random.seed(1900)


def legal(fen, moves):
    b = chess.Board(fen)
    try:
        for u in moves.split():
            b.push_uci(u)
    except ValueError:
        return False
    return True


picked, seen = collections.defaultdict(list), collections.Counter()
with open(sys.argv[1], 'rb') as fh:
    rows = io.TextIOWrapper(zstandard.ZstdDecompressor().stream_reader(fh, read_size=1 << 20), encoding='utf-8')
    next(rows)
    for row in rows:
        # id, fen, moves, rating, deviation, popularity, plays, themes, url, openings
        pid, fen, moves, rating, dev, pop, plays, themes, _ = row.split(',', 8)
        rating = int(rating)
        if rating < 1900 or int(dev) > 95 or int(pop) < 88 or int(plays) < 400:
            continue
        band = next(i for i, (a, b) in enumerate(BANDS) if a <= rating < b)
        for t in themes.split():
            cat = BY_THEME.get(t)
            if not cat:
                continue
            k = (cat, band)
            seen[k] += 1
            if len(picked[k]) < PER_BAND * 2:
                picked[k].append([pid, fen, moves, rating, themes])
            elif (j := random.randrange(seen[k])) < PER_BAND * 2:
                picked[k][j] = [pid, fen, moves, rating, themes]

data = json.load(open(FILE))
for cat in THEMES:
    have = data['puzzles'][cat]
    ids, added = {p[0] for p in have}, 0
    for band, (lo, hi) in enumerate(BANDS):
        room = PER_BAND - sum(lo <= p[3] < hi for p in have)
        for p in picked[cat, band]:
            if room <= 0:
                break
            if p[0] in ids or not legal(p[1], p[2]):
                continue
            have.append(p); ids.add(p[0]); room -= 1; added += 1
    have.sort(key=lambda p: p[3])
    print(f'{cat:16s} +{added} = {len(have)}, up to {have[-1][3]}')
data['groups'][0]['blurb'] = 'The most common way games are lost.'
json.dump(data, open(FILE, 'w'), separators=(',', ':'))
print('puzzles.json:', sum(len(v) for v in data['puzzles'].values()))
