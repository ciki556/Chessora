"""Links from the first mention of a chess term in a chapter back to the passage that explains it.

TERMS: id, chapter that explains the term, text to look for (regular expression). In the explaining chapter the first
paragraph that sets the term in italics (or else first mentions it) becomes the target; in every LATER chapter the first mention is linked.
"""
import re

TERMS = [
    ('castling', 'special-moves', r'castl(?:e|es|ed|ing)'), ('en-passant', 'special-moves', r'en passant'), ('promotion', 'special-moves', r'promot(?:e|es|ed|ion|ing)'),
    ('stalemate', 'check-mate-draw', r'(?<!can )stalemates?'), ('protected', 'first-captures', r'unprotected|undefended'),
    ('en-prise', 'why-games-are-lost', r'en prise'), ('loose-piece', 'safety-check', r'loose pieces?'), ('back-rank', 'safety-check', r'back[- ]rank(?: mates?)?'),
    ('tempo', 'how-lines-work', r'temp(?:o|i)'), ('initiative', 'how-lines-work', r'initiative'), ('zwischenzug', 'how-lines-work', r'zwischenzug|in-between moves?'),
    ('candidate-move', 'calculation', r'candidate moves?'),
    ('fork', 'tactical-motifs', r'(?:knight )?fork(?:s|ed|ing)?'), ('double-attack', 'tactical-motifs', r'double attacks?'), ('discovered-attack', 'tactical-motifs', r'discovered (?:attack|check)s?'),
    ('double-check', 'tactical-motifs', r'double checks?'), ('pin', 'tactical-motifs', r'pin(?:s|ned|ning)?'), ('skewer', 'tactical-motifs', r'skewer(?:s|ed)?'),
    ('undermining', 'tactical-motifs', r'remov(?:al of|e|ing) the (?:guard|defender)'), ('overloaded', 'tactical-motifs', r'overload(?:ed|ing)|overworked'), ('deflection', 'tactical-motifs', r'deflect(?:s|ed|ion|ing)?'),
    ('outpost', 'piece-activity', r'outposts?'), ('open-file', 'piece-activity', r'(?:half-)?open files?'), ('exchange', 'when-to-trade', r'the exchange(?= (?:up|down|sacrifice|for)|[.,;])'),
    ('opposition', 'king-and-pawn', r'the opposition'), ('key-square', 'king-and-pawn', r'key squares?'), ('rule-of-the-square', 'king-and-pawn', r'rule of the square'),
    ('passed-pawn', 'pawn-endings', r'passed pawns?'), ('lucena', 'rook-endings', r'Lucena(?: position)?'), ('philidor-position', 'rook-endings', r'Philidor position'),
]
TEXT = {'p': ['html'], 'ul': ['items'], 'fig': ['cap']}
SKIP = re.compile(r'(<a\b.*?</a>|<sup\b.*?</sup>|<[^>]+>)', re.S)      # never inside links, footnote numbers or tags


def _pieces(block):
    for key in TEXT.get(block['t'], []):
        v = block.get(key)
        if isinstance(v, list):
            for i in range(len(v)):
                yield v, i
        elif v:
            yield block, key


def _link(text, rx, href):
    parts = SKIP.split(text)
    for i in range(0, len(parts), 2):                        # even entries are plain text
        m = rx.search(parts[i])
        if m:
            parts[i] = parts[i][:m.start()] + f'<a class="term" href="{href}">{m.group(0)}</a>' + parts[i][m.end():]
            return ''.join(parts)
    return None


def apply(parts):
    order = [c for p in parts for c in p['chapters']]
    at = {c['id']: i for i, c in enumerate(order)}
    links = 0
    for tid, home, pat in TERMS:
        rx = re.compile(r'(?<![\w-])(?:' + pat + r')(?![\w-])', re.I)
        it = re.compile(r'<[ib]>(?:the |an? )?(?:' + pat + r')</[ib]>', re.I)
        blocks = [b for b in order[at[home]]['blocks'] if b['t'] in TEXT]
        plain = lambda b: ' '.join(o[k] for o, k in _pieces(b))
        target = next((b for b in blocks if it.search(plain(b))), None) or next((b for b in blocks if tid == 'protected' and '<i>protected</i>' in plain(b)), None) or next((b for b in blocks if rx.search(plain(b))), None)
        if not target:
            raise SystemExit(f'terms: "{tid}" is not explained in {home}')
        target.setdefault('terms', []).append(tid)
        for ch in order[at[home] + 1:]:
            for b in ch['blocks']:
                if b['t'] == 'fig':
                    continue
                hit = next(((o, k, t) for o, k in _pieces(b) if (t := _link(o[k], rx, f'#/book/{home}/{tid}'))), None)
                if hit:
                    hit[0][hit[1]] = hit[2]
                    links += 1
                    break
    return links
