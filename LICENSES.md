# Third-party material

| What | Where | Licence |
| --- | --- | --- |
| Inter Tight typeface by The Inter Project Authors | `css/fonts/`, `website/assets/fonts/` | SIL Open Font License 1.1, see `css/fonts/inter-tight-LICENSE.txt` |
| Stockfish 19 (WebAssembly build "stockfish.js" by Nathan Rugg) | `vendor/stockfish/` | GPL-3.0 — see `vendor/stockfish/COPYING.txt`; source: https://github.com/nmrugg/stockfish.js |
| chess.js 1.4.0 by Jeff Hlywa | `vendor/chess.js` | BSD-2-Clause — see `vendor/chess.js.LICENSE` |
| "Staunty" chess pieces by sadsnake1 (from the Lichess project) — the default set | `img/pieces/staunty/`, `website/assets/pieces/` | CC BY-NC-SA 4.0 — https://creativecommons.org/licenses/by-nc-sa/4.0/ (non-commercial use with attribution) |
| Chess piece images by Colin M. L. Burnett ("Cburnett") — the "Classic" set and the menu icons | `img/pieces/` | BSD-3-Clause / GFDL / GPL (tri-licensed), from Wikimedia Commons |
| three.js 0.170.0 by the three.js authors (website only) | `website/vendor/three/` | MIT, see `website/vendor/three/LICENSE` |
| Android Browser Helper 2.5.0 and AndroidX by Google (Android app only) | inside `website/chessora.apk` | Apache-2.0 — https://github.com/GoogleChrome/android-browser-helper |
| J. R. Capablanca, *Chess Fundamentals* (1921) | `sources/` | Public domain; text from Project Gutenberg ebook 33870 |
| Edward Lasker, *Chess Strategy* (1915) | `sources/` | Public domain; text from Project Gutenberg ebook 5614 |
| Wikipedia articles | `sources/wikipedia/`, quoted in `data/book.json` | CC BY-SA 4.0 — each article's revision is recorded in `sources/wikipedia/index.json` |
| Wikipedia articles on 14 famous games | `sources/wikipedia/games/`, moves and shortened notes in `data/masters.json` | CC BY-SA 4.0 — the revision is on the first line of each file and linked from each game |
| Wikibooks, *Chess Opening Theory* | `sources/wikibooks/`, quoted in `data/opening_lines.json` | CC BY-SA 4.0 — page addresses in `sources/wikibooks/index.json` |
| Lichess chess-openings (opening names) | `data/eco.json` | CC0 — https://github.com/lichess-org/chess-openings |
| Lichess puzzle database | `data/puzzles.json`, `data/safety.json` | CC0 |
| Videos by their makers, named under each one | linked in `data/videos.json`, played from YouTube, not copied | CC BY — each video's page, licence and review are in that file |
| chess.com and Lichess player APIs | used live by the pages about the player's own games | public APIs |
| Magnus Carlsen in Wijk aan Zee, 2023, photo by Frans Peeters Photography (cropped and resized) | `img/news/carlsen.jpg` | CC BY-SA 2.0 (https://creativecommons.org/licenses/by-sa/2.0), from https://commons.wikimedia.org/wiki/File:Magnus_Carlsen_Tata_2023_-_31.jpg |
| Zhu Jiner at the 2026 Chess Olympiad, photo by Yunfan Zhao / lichess.org (cropped and resized) | `img/news/zhu.jpg` | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0), from https://commons.wikimedia.org/wiki/File:Zhu_Jiner_at_the_46th_FIDE_Chess_Olympiad.jpg |
| Pranav V in 2022, photo by Kreymer (cropped and resized) | `img/news/pranav.jpg` | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0), from https://commons.wikimedia.org/wiki/File:PranavVenkatesh_2022.jpg |
| Lei Tingjie in Gibraltar, 2020, photo by GibChess (cropped and resized) | `img/news/lei.jpg` | CC BY 3.0 (https://creativecommons.org/licenses/by/3.0), from https://commons.wikimedia.org/wiki/File:Tan_Zhongyi_interview_with_Lei_Tingjie_as_translator_(cropped).jpg |
| Lichess broadcast API | used live by the News page for tournaments being played | public API |
| Lichess tablebase API | used live by the Endgame Trainer | public API (Syzygy tablebases) |

The site's own code (`js/`, `css/`, `website/`, `tools/`, `content/`) may be used under the MIT licence. Text quoted
from Wikipedia and Wikibooks inside `data/` stays under CC BY-SA 4.0.

No chess.com code, artwork or trademarks are used,
and this project is not affiliated with chess.com or Lichess.
