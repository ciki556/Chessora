"""Takes opponents out of the game data that is published with the site.

data/coach.json and data/calc.json are public files, so nobody but the player they were made from may be named in
them: no opponent names or ratings, no game links, and no chess.com game numbers inside the puzzle ids.

    python3 tools/anon.py        # clean both files (safe to run again)
"""
import json, re
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / 'data'
KEEP = ('color', 'date', 'tc', 'res')          # what the site shows about a game
B36 = '0123456789abcdefghijklmnopqrstuvwxyz'


def pid(old):
    """'123456789:7' (game number : move) -> a short id. js/ids.js has the same function: keep them in step."""
    if not re.fullmatch(r'\d+:\d+', old):
        return old
    out = ''
    for seed in (5381, 52711):
        a = seed
        for ch in old:
            a = (a * 33 ^ ord(ch)) & 0xffffffff
        s = ''
        while a:
            a, r = divmod(a, 36)
            s = B36[r] + s
        out += s.rjust(7, '0')
    return 'c' + out


def game(g):
    return {k: g[k] for k in KEEP if k in g}


def coach(d):
    for p in d['puzzles']:
        p['id'], p['game'] = pid(p['id']), game(p['game'])
    for r in d['repeated']:
        r['games'] = [game(g) for g in r['games']]
    if d.get('focus'):
        d['focus']['puzzles'] = [pid(i) for i in d['focus']['puzzles']]
    ids = [p['id'] for p in d['puzzles']]
    assert len(ids) == len(set(ids)), 'two puzzles got the same id'
    return d


def calc(d):
    for key in ('resp', 'eff'):
        for x in d[key]:
            x.pop('game', None)
            if x['id'].startswith('g:'):
                x['id'] = 'g:' + pid(x['id'][2:])
    return d


if __name__ == '__main__':
    for name, fn in (('coach', coach), ('calc', calc)):
        f = DATA / f'{name}.json'
        raw = f.read_text(encoding='utf-8')
        d = fn(json.loads(raw))
        f.write_text(json.dumps(d, separators=(',', ':'), ensure_ascii='\\u' in raw), encoding='utf-8')
        print(f'data/{name}.json: no opponents, links or game numbers')
