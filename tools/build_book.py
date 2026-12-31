#!/usr/bin/env python3
"""Assemble data/book.json, data/endgames.json and data/openings.json from content/*.py.

    python tools/build_book.py

The content files only *select and arrange* material from sources/: quotes are cut out of the
source files, board comments are checked to be word-for-word, and every move is replayed.
Then run tools/verify.py to check the positions against the tablebase and Stockfish.
"""
import importlib, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(HERE.parent / 'content'))
import booklib

METHOD = """
<div class="label" style="margin-bottom:6px">How this book was put together</div>
<p class="small">1. <b>Texts were downloaded, not remembered.</b> Capablanca's <i>Chess Fundamentals</i> comes from Project Gutenberg's mirror; the Wikipedia articles are stored as they were on the day they were copied. They are all in the <code>sources/</code> folder of this project.</p>
<p class="small">2. <b>The text is retold from those sources, not invented.</b> Each chapter reads as one continuous text, and facts taken from a source carry a footnote number; the notes at the end of the chapter say which book or article it comes from and where. Comments on the boards are still copied word for word from their sources, and the build stops if one does not match.</p>
<p class="small">3. <b>Positions are checked by machine.</b> Each endgame position was compared with the seven-piece tablebase, each tactical solution with Stockfish. Where a century-old line turns out not to be the best, the page says so.</p>
<p class="small">4. <b>Cross-checking.</b> Where several sources state the same point, the footnote names all of them. Modern books and articles that could not be opened are marked in the notes as not read: what is said about most of them comes from search-engine summaries. Treat those as a reading list and check the original before relying on a detail.</p>
<p class="small" style="margin:0">5. <b>What is not from a source.</b> The chapter on counting and its positions, the choice and order of the material, the practical instructions for using the site, the statistics from your linked games, and the software. Diagrams were drawn for the text and each caption was checked by a program.</p>
<p class="small" style="margin:10px 0 0">The text of the book is adapted from Wikipedia and other sources and is available under <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>. See <a href="#/licences">Licences and credits</a>.</p>
"""

for f in sorted((HERE.parent / 'content').glob('c*.py')):
    try:
        importlib.import_module(f.stem)
    except Exception as e:
        print(f'\nBUILD FAILED in {f.name}: {type(e).__name__}: {e}')
        raise
import prose  # noqa: E402
if '--dump' in sys.argv:
    out = Path(sys.argv[sys.argv.index('--dump') + 1])
    out.mkdir(parents=True, exist_ok=True)
    for p in booklib.PARTS:
        for ch in p['chapters']:
            (out / f'{ch["id"]}.txt').write_text(prose.dump(ch), encoding='utf-8')
    print('dumped chapters to', out)
if '--check' in sys.argv:
    # python3 tools/build_book.py --check CHAPTER_ID : validate one prose file, write nothing
    cid = sys.argv[sys.argv.index('--check') + 1]
    ch = next((c for p in booklib.PARTS for c in p['chapters'] if c['id'] == cid), None)
    if not ch:
        raise SystemExit(f'no chapter {cid}')
    try:
        prose.apply_one(ch, (prose.DIR / f'{cid}.txt').read_text(encoding='utf-8'), booklib.SOURCES)
    except prose.ProseError as e:
        raise SystemExit(f'FAILED: {e}')
    words = sum(len(re.sub(r'<[^>]+>', ' ', b.get('html', '')).split()) for b in ch['blocks'] if b['t'] in ('p', 'pq'))
    print(f'OK {cid}: {len(ch["blocks"])} blocks, {words} words of text, {len(ch["notes"])} notes, '
          f'{sum(1 for b in ch["blocks"] if b.get("fig"))} diagrams')
    raise SystemExit(0)
try:
    n = prose.apply(booklib.PARTS, booklib.SOURCES)
except prose.ProseError as e:
    print(f'\nBUILD FAILED: {e}')
    raise SystemExit(1)
print(f'prose: {n} chapters in book style')
import terms  # noqa: E402
print(f'terms: {terms.apply(booklib.PARTS)} links back to explanations')
booklib.write_all(METHOD)
