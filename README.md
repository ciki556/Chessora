# Chessora

[chessora.net](https://chessora.net): a chess study app for everyone from beginner to strong club player: a sourced book, an endgame
trainer against perfect defence, puzzles, blunder-check drills, board-vision sprints, a sparring bot that
plays the openings you actually face, and training made from your own chess.com and Lichess games.

Every push to main is deployed to chessora.net by Cloudflare. Visitors land on the website (`website/`), which has a demo
open to everyone and links to the app; the app itself needs an account (`js/gate.js`).

## Run it

1. Get the files: `git clone https://github.com/ciki556/chessora` (or *Code → Download ZIP* on GitHub).
2. Start the site:
   - **Windows:** double-click `start.bat`
   - **macOS / Linux:** `./start.sh`
3. Your browser opens **http://localhost:1300**.

You need Python 3 *or* Node.js installed — nothing else; there is no install step. Do not open
`index.html` directly: browsers block the chess engine on `file://` pages.

Everything runs on your computer. Progress is stored in your browser (*My Games → Export progress* makes a
backup). Two things use the internet when it is there: the Endgame Trainer asks the Lichess tablebase for
perfect moves (it falls back to the built-in Stockfish when offline), and *My Games* and the other
pages about your own play read your games from the public APIs of chess.com and Lichess.

The Android app is in `android/` (see `android/README.md`).

The public website that presents the app is in `website/` (see `website/README.md`); with the local site running it is at
http://localhost:1300/website/.

## What is in it

| Page | What it does |
| --- | --- |
| **Home** | Your rating and the next hundred, everything due for repetition today (own mistakes, opening lines, missed puzzles), and a 40-minute daily session. |
| **Warm-up** | The first part of the daily session, about 7 minutes in one go: 3 blunder checks (*Safe or blunder?*), 3 puzzles at your level, 1 calculation puzzle and 1 knight-hops sprint. Leave it half-way and it goes on where you stopped (`js/warmup.js` holds the parts). |
| **Lessons** | A trail through the whole book. Each stop is a short live lesson: the knight talks (out loud if you like), shows moves on the board and asks you to answer, with puzzles, endgames and games in between. Every lesson can also be read as a chapter. |
| **The Book** | 40 chapters in 8 parts: Stop blundering · Calculation and visualisation · What the pieces are worth · Attack, defence and plans · Endgames · Opening principles and what you face · Openings · Getting better. |
| **Openings** | 117 openings and 350 lines, the most popular first, with a search field for names (also of lines) and moves (`e4 c5`). Every opening is a card with its position; pick White or Black, or fold it out and choose a line. The knight first shows each move with an arrow and says why, then you play the line from memory; learnt lines come back for review at growing intervals. The 14 openings of the book (87 lines, incl. the Traxler) also have a chapter with the full story of every move: what it does, the Wikibooks explanation and Stockfish's verdict. |
| **Endgame Trainer** | 26 theoretical positions (basic mates, king and pawn, pawn endings, Lucena, Philidor, queen v pawn…). Every move you make is checked; a slip is shown with the move that kept the result. |
| **Puzzles** | 5,797 positions from the Lichess puzzle database in 29 themes, chosen around your level, with a rating that follows your results. Missed puzzles come back after 1, 3 and 7 days (*To redo*). Runs of 3 or 5 minutes and a *Puzzle streak* get harder with every puzzle. **Blind** mode freezes the board after the first move. |
| **Guess the Move** | 14 famous games from the winner's side, whole or only the key moments. Points for the move played or one as good, with the notes of the Wikipedia articles (`tools/build_masters.mjs` builds `data/masters.json`). |
| **Blunder Check** | *Safe or blunder?* · *Find the loose pieces* · *Count the checks and captures* · *Think it through* (the five-question routine on real positions). |
| **Calculation Gym** | Five modules (blind calculation, tactical calculation, opponent response, calculation efficiency, speed), a Calculation Rating per skill, a 25-minute daily session and a progress dashboard. Positions from Lichess and your games, every move pre-scored by Stockfish (`tools/build_calc.py` builds `data/calc.json`). |
| **Profile** | Log in, link a chess.com or Lichess account (or both) and see your ratings. Setup: `supabase/README.md`. |
| **Progress** | Rating graph, training calendar, serious mistakes per game by month, puzzle rating. |
| **Board Vision** | Timed sprints: square colours, find the square, knight hops, lines without a board. |
| **Play the Coach** | A whole game against the knight at a rating from 400 to 2600, with three presets (600, 1200, 1900). It says what its moves do, stops you before a mistake so you can try again, and gives hints. *Mark mistakes and blunders* (off by default) labels the bad moves of both sides, the coach's own included. Ratings are approximate: `tools/calibrate_coach.mjs` plays them against each other. |
| **Sparring** | A Stockfish-based bot that steers into a chosen opening (17 line-ups taken from your games), six strengths, optional 10-minute clock and a blunder alarm. *Your weak spots* starts from positions where you went wrong in your own games and tells you whether you avoided the mistake. |
| **My Mistakes** | Link a chess.com or Lichess account and turn up to 10 of your games a day into puzzles from your own blunders. Stockfish runs on your device. |
| **Game Review** | Pick a chess.com or Lichess game, a sparring game or paste a PGN. Stockfish checks every move on your device and the knight from the logo talks you through it: labels from Brilliant to Blunder, accuracy, an evaluation graph, key moments, *Try again* on mistakes, engine lines and a free analysis board. Your serious mistakes can be saved as puzzles for *My Mistakes*. |
| **My Games** | Recent games from chess.com or Lichess, a per-game review checklist, a mistake log, and a ranking of your leaks with links to the chapter and drill for each. |
| **Tour** | Right after the first log-in to a new account, whatever page it lands on, Home opens and the knight shows the site around (`js/tour/`: `steps.js` holds the words, `acts.js` his moves). Replay it from Settings. |
| **Settings** | Light or dark mode, ten backgrounds and ten whole themes (`tools/build_looks.mjs` draws them), five dark colorways (Graphite by default, Espresso, Baize, Midnight, Plum), accent color, board colors and piece set. |
| **Sources** | Every work the book draws on, how far it was actually read, and why it is trusted. |

## Animations and sounds

- `js/fx.js` with `css/fx.css`: buttons, moves on every board (`Board.moved`), right and wrong answers, the wave over a solved puzzle, the streak note, ratings.
- `js/sound.js`: the everyday sounds, made with Web Audio (no files), on the sound set chosen in Settings (wood by default).
- `js/mate.js`: the three checkmate scenes of Sparring and Play the Coach, chosen in Settings; Game Review has none. `js/cine.js` is their own sound, apart from the sound sets, with its own volume in Settings (40% by default).
- `js/views/trail.js`: the pawn hops down to the next lesson. Going on from the end of a chapter counts it as read.

With "reduce motion" on, only the sounds and the end states stay. To try everything, open http://localhost:1300/fx-lab.html.

## Pictures

`js/scenes.js` draws the headers of Endgame Trainer, Board Vision, Blunder Check, Calculation Gym, Puzzles, Sparring, Guess the Move, Sources, My Games, My Mistakes, Profile, Progress and Streak, the medals and the drill
pictures, all as SVG from the site's own pieces and knight. Six of them show the reader's own numbers: the stage lights a lamp for every Guess the Move game played, the tapes under the television are the last ten games, the jigsaw gains a piece with every puzzle, the knight on the
mountain stands where the rating is between two hundreds, the camp fire grows with the streak, and every star is a day trained.
They move a little (`css/style.css`, "illustrated headers"): clouds, a tumbleweed, the eye, the lamp. The camp fire goes out after five
minutes on the page and burns again on the next visit. With "reduce motion" on, the pictures stand still.

## News

- Articles are in `data/news.json`, newest first by `date`, written by us from facts and results. Do not paste text from a news site. A paragraph that starts with `# ` is a heading.
- Every article names its source and has a photo in `img/news/` under a free licence (Wikimedia Commons), with author, licence and page. Add the photo to `LICENSES.md` too.
- "Live now" reads the tournaments being played from the Lichess broadcast API in the browser (`js/news.js`). Without a connection only that part is missing.

## Sizes on a phone

`css/compact.css` is loaded last and makes everything at 900px and narrower a size smaller. The boards are not touched by it.

## Videos

Chapters, finished lessons and opening cards offer optional videos in which a person explains the subject, grandmasters first where
there is one (`js/videos.js`, data in `data/videos.json`). Openings without a chapter go by their own id there. Nothing is loaded from YouTube until play is pressed.

**Every video must be usable in a paid app too.** Only CC0, public domain, CC BY and CC BY-SA are let in, and only from whoever
made the video. Before one is added, the agent in `.claude/agents/video-licence-reviewer.md` looks at its page and its channel;
the verdict is stored with the video under `review`. `tools/check_videos.mjs` refuses anything without it.
If the app becomes a paid one, the licences still hold, but the videos must stay free to watch: YouTube's developer policies do not
allow charging people to watch its player. Keep them outside the paywall and do not sell them as a feature. YouTube's CC option is counted
as CC BY 3.0 up to 31 July 2025 and CC BY 4.0 after that (according to Wikimedia Commons).

```bash
node tools/check_videos.mjs --online   # the rules, and whether every video is still there under the same licence
```

## Where the teaching comes from

Nothing in the book is original writing.

- **Read in full and quoted word for word:** J. R. Capablanca, *Chess Fundamentals* (1921) and Edward
  Lasker, *Chess Strategy* (1915) — both public domain — about 60 Wikipedia articles, and 267 pages of the
  Wikibooks opening book *Chess Opening Theory* (both CC BY-SA 4.0), stored in `sources/`.
- **Checked by machine:** every endgame position against the Lichess seven-piece tablebase, every tactical
  line with Stockfish (`tools/verify.py`, 69 checks). Where an old verdict does not hold up, the chapter says so.
- **Cited but not read:** modern coaching material (Heisman, Silman, Nunn, Kotov, Studer, ChessDojo, the
  Woodpecker Method…) could not be opened on the machine that built the site. It appears only as clearly
  marked paraphrase with a dashed source chip, never as a quotation. Treat those entries as the reading list.

The build enforces this: `tools/build_book.py` cuts each quotation out of the stored text by its first and
last words, refuses any board comment or quoted phrase that is not found word for word in its source, and
replays every move. Blue "Editor's note" boxes and the training plan are the
only parts written for this site, and they are labelled. The knight's talk in the live lessons
(`content/lessons.mjs`) and in the opening trainer (`js/openingtalk.js`) is also written for this site; the lessons follow the chapter of the same name.

## Rebuilding (optional)

Only needed if you want to change the content. Requires Python 3 with `pip install "chess<1.12"`.

```bash
python tools/build_book.py                      # content/*.py + sources/  ->  data/book.json, endgames.json, openings.json
```

```bash
node tools/build_lessons.mjs                    # content/lessons.mjs + data/book.json  ->  data/lessons.json (checks every move)
```

```bash
python tools/verify.py path/to/stockfish.js     # tablebase + engine check of every position (engine runs under node)
```

```bash
python3 tools/import_coach.py "/path/to/Sah trener 2"   # refresh data/coach.json (My Mistakes) after Šah trener has analysed new games
python3 tools/build_book.py                              # then rebuild, so the opening chapters link to the new counts
```

```bash
python tools/fetch_wikipedia.py                 # download any missing Wikipedia source texts
```

```bash
python tools/fetch_wikibooks.py --lines         # store the Wikibooks pages along every opening line
```

```bash
python tools/annotate_openings.py path/to/stockfish.js   # what each opening move does + engine verdicts
```

```bash
python tools/build_more_openings.py path/to/stockfish.js   # content/more_openings.txt  ->  data/more_openings.json: the openings without a chapter and the order of the page
```

```bash
node tools/build_eco.mjs path/to/lichess-org/chess-openings   # opening names for the Game Review -> data/eco.json
node tools/test_review.mjs                                    # checks of the Game Review's rules (no engine needed)
node tools/build_masters.mjs                                  # famous games for Guess the Move -> data/masters.json (takes about 6 minutes)
node tools/calibrate_coach.mjs 900-1200                         # plays two ratings of the coach against each other for 50 seconds
node tools/test_training.mjs                                  # checks of Lichess games, missed puzzles and Guess the Move data
```

`tools/filter_puzzles.py` and `tools/build_puzzles.py` rebuild the puzzle sets from the Lichess database
download (`lichess_db_puzzle.csv.zst`, about 300 MB; needs `pip install zstandard`).

## Licences

Bundled engine, pieces, texts and data: see [LICENSES.md](LICENSES.md). The colour scheme is inspired by
chess.com; no chess.com code or artwork is used, and the project is not affiliated with chess.com or Lichess.
