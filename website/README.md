# Chessora website

The public page for the app. No build step: plain HTML, CSS and modules, three.js is in `vendor/`.

- Open it: start the local site (`./start.sh` or `start.bat`) and go to http://localhost:1300/website/
- It uses files of the app next to it (`../js`, `../css`, `../vendor`), so both are published together. Visitors without an
  account who open the app's address are sent here (`../js/gate.js`).
- `demo.html`, `js/demo.js`, `js/lostform.js`, `js/lostmove.js`: *Find the move that lost you the game*, open to everyone.
  Checks: `node website/tools/test_lost.mjs`
- `js/content.js`: the screens and the texts that repeat
- `js/scene.js`, `js/phone.js`, `js/pieces.js`: the 3D phone, pieces and shadows. Without WebGL a flat phone is shown.
- The wood is a shader in `js/pieces.js`; its colours are in `WOOD`.
- `js/guide.js`, `js/guidefx.js`, `css/guide.css`: the knight who shows visitors around. It is the app's mascot and moves with the
  app's tour code (`../js/tour/`). Scrolling: he hops to whatever part is on screen, in any order, and says one line; the page is
  left alone. Clicking "Show me around": he leads, with the dark board, the lit-up part and a small zoom, until the visitor
  scrolls. His stops and lines are in `STOPS`. Checks: `node website/tools/test_guide.mjs`
- `js/puzzle.js`: the playable mate in two. `js/mate.js` ends it with the app's Spotlight scene (`../js/mate.js`)

After the app changes, run these again (they need Playwright):

```bash
node website/tools/capture.mjs
```

```bash
node website/tools/puzzles.mjs
```

`capture.mjs` photographs the real app in light mode with a made-up player. `puzzles.mjs` takes Lichess puzzle ids.
