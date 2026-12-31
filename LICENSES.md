# Third-party material

| What | Where | Licence |
| --- | --- | --- |
| Inter Tight typeface by The Inter Project Authors | `css/fonts/` | SIL Open Font License 1.1, see `css/fonts/inter-tight-LICENSE.txt` |
| Stockfish.js 19.0.1 (WebAssembly build by Nathan Rugg; © Chess.com, LLC and the Stockfish authors), unmodified | `vendor/stockfish/` | GPL-3.0 — see `vendor/stockfish/COPYING.txt`; source: https://github.com/nmrugg/stockfish.js/tree/v19.0.1 |
| supabase-js by Supabase | `vendor/supabase/` | MIT — see `vendor/supabase/LICENSE` |
| chess.js 1.4.0 by Jeff Hlywa | `vendor/chess.js` | BSD-2-Clause — see `vendor/chess.js.LICENSE` |
| "Staunty" chess pieces by sadsnake1 (from the Lichess project) — the default set | `img/pieces/staunty/` | CC BY-NC-SA 4.0 — https://creativecommons.org/licenses/by-nc-sa/4.0/ (attribution; **non-commercial only**: replace this set before the site earns money) |
| Chess piece images by Colin M. L. Burnett ("Cburnett") — the "Classic" set and the menu icons | `img/pieces/` | BSD-3-Clause, see `vendor/cburnett.LICENSE.txt` (also GFDL / GPL), from Wikimedia Commons |
| J. R. Capablanca, *Chess Fundamentals* (1921) | `sources/` | Public domain; text from Project Gutenberg ebook 33870 |
| Wikipedia articles | `sources/wikipedia/`, retold in `content/` and `data/book.json` | CC BY-SA 4.0 — the revision (or, for some, only the date of the copy) is recorded in `sources/wikipedia/index.json` |
| Wikibooks, *Chess Opening Theory* | `sources/wikibooks/`, quoted in `data/opening_lines.json` | CC BY-SA 4.0 — page addresses in `sources/wikibooks/index.json` |
| Lichess chess-openings (opening names) | `data/eco.json` | CC0 — https://github.com/lichess-org/chess-openings |
| Lichess puzzle database | `data/puzzles.json`, `data/safety.json` | CC0 |
| chess.com and Lichess player APIs | used live by Profile, My Games, My Mistakes and Game Review | no licence: used under the terms of each service |
| Lichess tablebase API | used live by the Endgame Trainer | public API (Syzygy tablebases) |

The site's own code (`js/`, `css/`, `tools/`, `supabase/`) may be used under the MIT licence.

The text of the book is adapted from Wikipedia and Wikibooks, so it is **not** MIT: `content/`, `data/book.json`,
`data/openings.json`, `data/endgames.json` and `data/opening_lines.json` are under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The name Chessora and the logo are not licensed.

Edward Lasker's *Chess Strategy* must not be added back: he died in 1981, so the book is public domain in the USA but
still protected in countries that count 70 years from the author's death (the EU, Serbia and others).

Apart from the open-source engine listed above, no chess.com code or artwork is used. This project is not affiliated
with, endorsed by or sponsored by Chess.com or Lichess. Visitors see these credits at `#/licences` (`js/views/legal.js`).
