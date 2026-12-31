# Chessora website

The public page for the app. No build step: plain HTML, CSS and modules, three.js is in `vendor/`.

- Open it: start the local site (`./start.sh` or `start.bat`) and go to http://localhost:1300/website/
- It uses files of the app next to it (`../js`, `../css`, `../vendor`), so both are published together. Visitors without an
  account who open the app's address get the app's own welcome page (`../js/gate.js`), not this one.
- `demo.html`, `js/demo.js`, `js/lostform.js`, `js/lostmove.js`: *Find the move that lost you the game*, open to everyone.
  Checks: `node website/tools/test_lost.mjs`
- `js/content.js`: the screens and the texts that repeat
- `js/scene.js`, `js/phone.js`, `js/pieces.js`: the 3D phone, pieces and shadows. Without WebGL a flat phone is shown.
- `js/puzzle.js`: the playable mate in two

After the app changes, run these again (they need Playwright):

```bash
node website/tools/capture.mjs
```

```bash
node website/tools/puzzles.mjs
```

`capture.mjs` photographs the real app in light mode with a made-up player. `puzzles.mjs` takes Lichess puzzle ids.
`assets/knight.webp` is the hero's knight, rendered with `node website/tools/knight.mjs`.
