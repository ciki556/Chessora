# Project 1300 website

The public page for the app. No build step: plain HTML, CSS and modules, three.js is in `vendor/`.

- Open it: start the local site (`./start.sh` or `start.bat`) and go to http://localhost:1300/website/
- `js/content.js`: the screens, the texts that repeat, and `APP_URL`, where "Open the app" goes (`../`, the app next to it)
- `js/scene.js`, `js/phone.js`, `js/pieces.js`: the 3D phone, pieces and shadows. Without WebGL a flat phone is shown.
- The wood is a shader in `js/pieces.js`; its colours are in `WOOD`. The knight is the mascot and stays plain.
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
