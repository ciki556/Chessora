"""Book-style chapters: content/prose/<chapter-id>.txt replaces a chapter's quote boxes and notes with
continuous text, numbered diagrams and footnotes. The chapter's boards, drills and exercises (built by
content/c*.py) are kept and placed in the text with @use.

Markup, one item per paragraph (paragraphs are separated by a blank line):

    # Heading                       a section heading
    ## Subheading                   a smaller heading
    Any other paragraph             text. Inline: **bold**, *italic*, HTML tags, footnotes [^src] or
                                    [^src|where in the source], where src is a source id of the book
                                    (cap, edl, wp:Lucena_position, heisman, ...).
    > A short quotation             set in the text as a quotation (still needs a footnote)
    @fig FEN | caption | key=value  a numbered diagram. Keys: arrows=e2e4,g1f3  marks=e4:good,f7:bad
                                    orient=black   (the caption may contain footnotes)
    @use b12                        an existing block of the chapter (board, drill, table, line...)
    @drop b13                       an existing interactive block that is deliberately left out
    @me KEY                         the reader's own numbers (js/meblocks.js); hidden for now, see js/views/book.js
    @list                           the lines that follow, each starting with "- ", form a list
    % comment                       ignored

Every interactive block of the chapter must be used or dropped, so nothing disappears by accident.
"""
import html as _html, re
from pathlib import Path

import chess

ROOT = Path(__file__).resolve().parent.parent
DIR = ROOT / 'content' / 'prose'
KEEP = {'line', 'solve', 'play', 'oline', 'drill', 'checklist', 'diagram', 'table', 'html', 'me'}
BOARDS = {'line', 'solve', 'play', 'diagram', 'oline', 'fig'}


class ProseError(Exception):
    pass


def _inline(text, notes, sources, where):
    def fn(m):
        src, loc = m.group(1).strip(), (m.group(2) or '').strip() or None
        if src not in sources:
            raise ProseError(f'{where}: unknown source id "{src}"')
        key = (src, loc)
        if key not in notes:
            notes[key] = len(notes) + 1
        n = notes[key]
        return f'<sup class="fn"><a href="#fn-{n}" id="fr-{n}">{n}</a></sup>'
    text = re.sub(r'\[\^([^\]|]+)(?:\|([^\]]*))?\]', fn, text)
    text = text.replace('</sup><sup class="fn">', '</sup><sup class="fn more">')   # directly after another number: gets a comma
    text = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', text)
    text = re.sub(r'(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])', r'<i>\1</i>', text)
    return text


def _sq(s, where):
    if not re.fullmatch(r'[a-h][1-8]', s):
        raise ProseError(f'{where}: bad square "{s}"')
    return s


def _fig(spec, notes, sources, where):
    parts = [p.strip() for p in spec.split('|')]
    fen = parts[0]
    try:
        b = chess.Board(fen)
    except ValueError as e:
        raise ProseError(f'{where}: bad FEN {fen}: {e}')
    if not b.is_valid():
        raise ProseError(f'{where}: illegal position {fen} ({b.status()!r})')
    fig = dict(t='fig', fen=fen, cap='', orient='white')
    for p in parts[1:]:
        m = re.fullmatch(r'(arrows|marks|orient)=(.*)', p)
        if not m:
            fig['cap'] = _inline(p, notes, sources, where)
            continue
        k, v = m.groups()
        if k == 'orient':
            if v not in ('white', 'black'):
                raise ProseError(f'{where}: orient must be white or black')
            fig['orient'] = v
        elif k == 'arrows':
            fig['arrows'] = []
            for a in v.split(','):
                a = a.strip()
                col = 'green'
                if ':' in a:
                    a, col = a.split(':')
                fig['arrows'].append(dict(from_=_sq(a[:2], where), to=_sq(a[2:4], where), color=col))
            fig['arrows'] = [dict(('from' if kk == 'from_' else kk, vv) for kk, vv in x.items()) for x in fig['arrows']]
        else:
            fig['marks'] = {}
            for x in v.split(','):
                sq, cls = x.strip().split(':')
                fig['marks'][_sq(sq, where)] = cls
    return fig


def apply_one(ch, text, sources):
    where = f'prose/{ch["id"]}.txt'
    old = {b['id']: b for b in ch['blocks']}
    notes, out, used = {}, [], set()
    paras = [p.strip('\n') for p in re.split(r'\n\s*\n', text) if p.strip() and not p.strip().startswith('%')]
    for p in paras:
        lines = [l for l in p.split('\n') if not l.startswith('%')]
        p = '\n'.join(lines).strip()
        if p.startswith('@use ') or p.startswith('@drop '):
            for l in lines:
                cmd, bid = l.split()
                if bid not in old:
                    raise ProseError(f'{where}: no block {bid} in chapter {ch["id"]}')
                used.add(bid)
                if cmd == '@use':
                    b = dict(old[bid])
                    cites = list(b.get('cites') or []) + ([b['src']] if b.get('src') and b['t'] != 'quote' else [])
                    b['notes'] = [_note(notes, c) for c in dict.fromkeys(cites) if c in sources]
                    out.append(b)
            continue
        if p.startswith('@me '):
            out.append(dict(t='me', key=p[4:].strip()))
            continue
        if p.startswith('@fig '):
            out.append(_fig(p[5:].replace('\n', ' '), notes, sources, where))
            continue
        if p.startswith('@list'):
            items = [l[2:].strip() for l in lines[1:] if l.startswith('- ')]
            out.append(dict(t='ul', items=[_inline(i, notes, sources, where) for i in items]))
            continue
        if p.startswith('## '):
            out.append(dict(t='h', level=3, text=p[3:].strip()))
        elif p.startswith('# '):
            out.append(dict(t='h', text=p[2:].strip()))
        elif p.startswith('> '):
            out.append(dict(t='pq', html=_inline(' '.join(l.lstrip('> ') for l in lines), notes, sources, where)))
        elif p.startswith('@'):
            raise ProseError(f'{where}: unknown command {p.split()[0]}')
        else:
            out.append(dict(t='p', html=_inline(' '.join(lines), notes, sources, where)))
    missing = [b['id'] for b in ch['blocks'] if b['t'] in KEEP and b['id'] not in used]
    if missing:
        raise ProseError(f'{where}: blocks not placed with @use or @drop: {", ".join(missing)} '
                         f'({", ".join(old[m]["t"] for m in missing)})')
    n = 0
    for b in out:
        if b['t'] in BOARDS:
            n += 1
            b['fig'] = n
    ch['blocks'] = out
    ch['notes'] = [dict(n=v, src=k[0], loc=k[1]) for k, v in sorted(notes.items(), key=lambda kv: kv[1])]
    ch['prose'] = True


def _note(notes, src):
    key = (src, None)
    if key not in notes:
        notes[key] = len(notes) + 1
    return notes[key]


def apply(parts, sources):
    done = 0
    for p in parts:
        for ch in p['chapters']:
            f = DIR / f'{ch["id"]}.txt'
            if f.exists():
                apply_one(ch, f.read_text(encoding='utf-8'), sources)
                done += 1
    return done


def dump(ch):
    """A readable listing of a chapter's current blocks, for writing its prose file."""
    out = [f'# {ch["id"]}: {ch["title"]}', ch.get('summary') or '']
    for b in ch['blocks']:
        t = b['t']
        tag = f'[{b["id"]} {t}]' + (' (KEEP: @use or @drop)' if t in KEEP else '')
        src = b.get('src') or ''
        cites = ','.join(b.get('cites') or [])
        body = ''
        if t in ('quote', 'note', 'html'):
            body = re.sub(r'<[^>]+>', '', b['html'])
        elif t == 'h':
            body = b['text']
        elif t == 'points':
            body = (b.get('title') or '') + '\n' + '\n'.join(f'  - {re.sub(r"<[^>]+>", "", i["html"])}  {{{",".join(i.get("cites") or [])}}}' for i in b['items'])
        elif t == 'table':
            body = ' | '.join(re.sub(r'<[^>]+>', '', x) for x in (b.get('head') or [])) + '\n' + '\n'.join('  ' + ' | '.join(re.sub(r'<[^>]+>', '', str(x)) for x in r) for r in b['rows'])
        elif t in ('line', 'solve', 'play', 'diagram'):
            body = ' / '.join(str(x) for x in [b.get('title'), b.get('cap'), b.get('fen'), b.get('pgn'), b.get('prompt'), b.get('explain'), b.get('text'), b.get('task')] if x)
            body = re.sub(r'<[^>]+>', '', body)
        elif t == 'oline':
            body = f'{b.get("title")} — {b.get("line")}'
        elif t == 'drill':
            body = f'{b["label"]} → {b["href"]}'
        elif t == 'checklist':
            body = '\n'.join('  - ' + re.sub(r'<[^>]+>', '', i) for i in b['items'])
        out.append(f'{tag} src={src} cites={cites}\n{_html.unescape(body)}')
    return '\n\n'.join(out)
