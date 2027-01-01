#!/usr/bin/env python3
"""The openings without a book chapter, and the order of the Openings page.

    python tools/build_more_openings.py path/to/stockfish-19-lite-single.js      (engine runs under node)

Reads content/more_openings.txt, describes and checks every move like tools/annotate_openings.py does (same facts, same
engine cache) and writes data/more_openings.json, which js/openings.js adds to data/opening_lines.json.
"""
import json, os, re, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import chess, chess.engine
ROOT = Path(__file__).resolve().parent.parent
sys.path[:0] = [str(ROOT / 'tools'), str(ROOT / 'content')]
import annotate_openings as ann  # noqa: E402
from c80_lines import OPENINGS  # noqa: E402

FILES = 'abcdefgh'


def slug(s):
    import unicodedata
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower().replace("'", '')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def movetext(sans):
    return ' '.join((f'{i // 2 + 1}. ' if i % 2 == 0 else '') + s for i, s in enumerate(sans))


def read():
    order, ops, seen = [], [], {o['id'] for o in OPENINGS}
    for no, row in enumerate((ROOT / 'content' / 'more_openings.txt').read_text(encoding='utf-8').splitlines(), 1):
        if not row.strip() or row.startswith('#'):
            continue
        if row.startswith('@'):
            order.append(row[1:].strip())
        elif row.startswith('='):
            oid, name, side, moves, idea = (x.strip() for x in row[1:].split('|'))
            if oid in seen or side not in 'wb':
                raise SystemExit(f'line {no}: bad opening {oid}')
            seen.add(oid); order.append(oid)
            ops.append(dict(id=oid, name=name, side=side, moves=moves.split(), idea=idea, lines=[]))
        elif row.startswith('-'):
            head, moves = (x.strip() for x in row.split('|'))
            victim = head[1] if head[1] in 'wb' and head[2] == ' ' else None
            name, op = head[2 if victim else 1:].strip(), ops[-1]
            seq = moves[1:].split() if moves.startswith(':') else op['moves'] + moves.split()
            op['lines'].append(dict(id='x-' + op['id'] + '-' + slug(name), name=name, victim=victim, seq=seq))
        else:
            raise SystemExit(f'line {no}: cannot read {row!r}')
    missing = {o['id'] for o in OPENINGS} - set(order)
    if missing or len(order) != len(set(order)):
        raise SystemExit(f'every opening must be in the order once; missing: {missing}')
    return order, ops


def quiet(b, mv):
    """A sentence for the moves that attack and defend nothing: the trainer uses it when the facts give no reason."""
    p, a, me = b.piece_at(mv.from_square), b.copy(), b.turn
    a.push(mv)
    f, r = chess.square_file(mv.to_square), chess.square_rank(mv.to_square)
    rel = r if me else 7 - r
    sq = lambda ff, rr: chess.square_name(chess.square(ff, rr if me else 7 - rr))
    home = lambda ff, kind: b.piece_at(chess.square(ff, 0 if me else 7)) == chess.Piece(kind, me)
    if p.piece_type == chess.PAWN:
        if f in (1, 6) and rel == 2 and home(2 if f == 1 else 5, chess.BISHOP):
            return f'It makes a home for the bishop on {sq(f, 1)}.'
        if f in (0, 7) and rel == 2:
            near = [s for s in chess.SquareSet(a.attacks(mv.to_square)) ]
            return f'It keeps {"Black" if me else "White"}’s pieces out of {chess.square_name(near[0])}.'
        held = [s for s in chess.SquareSet(a.attacks(mv.to_square)) if a.piece_at(s) == chess.Piece(chess.PAWN, me)]
        if held:
            return f'It supports the pawn on {" and ".join(chess.square_name(s) for s in held)}.'
        if f in (2, 3, 4) and rel in (1, 2):
            inner = [s for s in chess.SquareSet(a.attacks(mv.to_square)) if chess.square_file(s) in (3, 4)]
            if inner:
                return f'It prepares to fight for {chess.square_name(inner[0])}.'
        side = 'queenside' if f < 3 else 'kingside' if f > 4 else 'centre'
        return f'It takes space {"in the" if side == "centre" else "on the"} {side}.'
    hit = b.attackers(not me, mv.from_square)
    if p.piece_type == chess.KING:
        return 'The king steps to a better square.'
    name = ann.NAME[p.piece_type]
    weaker = [s for s in hit if ann.VAL[b.piece_at(s).piece_type] < ann.VAL[p.piece_type]]
    if weaker or (hit and not b.attackers(me, mv.from_square)):
        return f'The {name} was under attack and moves to safety.'
    if p.piece_type == chess.ROOK:
        own = [s for s in chess.SquareSet(chess.BB_FILES[f]) if b.piece_at(s) == chess.Piece(chess.PAWN, me)]
        return f'The rook takes its place on the {"" if own else "open "}{FILES[f]}-file.'
    if p.piece_type == chess.QUEEN:
        return 'The queen takes a better square.'
    return f'The {name} moves to a better square.'


def build(op):
    """One opening: its entry, its lines, a report and the engine results, worked out in a process of its own."""
    lines, report, had = {}, [], set(ann.cache)
    for L in op['lines']:
        try:
            plies = ann.annotate(L['seq'], bool(L['victim']))
        except ValueError as e:
            raise SystemExit(f"{L['id']}: {e}")
        b, main_ = chess.Board(), []
        for i, p in enumerate(plies):
            mv = chess.Move.from_uci(p['uci'])
            q = dict(san=p['san'], uci=p['uci'], fen=p['fen'], facts=p['facts'], n=i // 2 + 1, t='wb'[i % 2], quiet=quiet(b, mv))
            if p['mark']:
                q.update(mark=p['mark'], best=p['best'], loss=p['loss'])
            main_.append(q); b.push(mv)
        lines[L['id']] = dict(id=L['id'], opening=op['id'], name=L['name'], trap=bool(L['victim']), victim=L['victim'], main=main_)
        end = plies[-1]['eval'] or {}
        report.append(f"{L['id']:60s} {L['victim'] or ' '} end {end.get('cp', end)}  "
                      + ' '.join(f"{i // 2 + 1}{'.' if i % 2 == 0 else '…'}{p['san']}{p['mark']}(-{p['loss']}, {p['best']})" for i, p in enumerate(plies) if p['mark'] or p['loss'] >= 80))
    entry = dict(id=op['id'], name=op['name'], side=op['side'], idea=op['idea'], movesText=movetext(op['moves']), lines=list(lines))
    return entry, lines, report, {k: v for k, v in ann.cache.items() if k not in had}


def job(task):
    op, engine = task
    ann.eng = chess.engine.SimpleEngine.popen_uci(['node', engine])
    try:
        return build(op)
    finally:
        ann.eng.quit()      # an engine left open keeps the process from ending


def main():
    order, ops = read()
    out = dict(order=order, openings={}, lines={})
    ids = [l['id'] for op in ops for l in op['lines']]
    if len(ids) != len(set(ids)):
        raise SystemExit('a line name is used twice in one opening')
    jobs = max(1, min(os.cpu_count() or 1, 8))
    with ProcessPoolExecutor(jobs) as pool:
        for entry, lines, report, found in pool.map(job, [(op, sys.argv[1]) for op in ops]):
            out['openings'][entry['id']] = entry
            out['lines'].update(lines)
            ann.cache.update(found)
            print('\n'.join(report), flush=True)
    ann.CACHE_PATH.write_text(json.dumps(ann.cache))
    (ROOT / 'data' / 'more_openings.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(len(out['openings']), 'openings,', len(out['lines']), 'lines')


if __name__ == '__main__':
    main()
