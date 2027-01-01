// The 3D checkmate films (js/mate.js loads this when it needs one). A film gives: dur (seconds), cues ([time, sound, { i, buzz }]) and
// update(time), which sets everything for that moment.
import { createStage } from './stage.js';
import { crow } from './crow.js';
import { hole } from './hole.js';
import { midnight } from './midnight.js';

const FILMS = { crow: [crow, { mirror: true }], hole: [hole, { shadows: false, far: 9000 }], midnight: [midnight, { mirror: true }] };
/** cast: { type, color } of the mating piece, side (-1 or 1: where it comes from), allies: the kinds of the other pieces that shut him in, and for
 *  the black hole the squares: king, from, to, others ([[square, kind]]). */
export async function makeFilm(canvas, name, size, cast) {
  const [make, opts] = FILMS[name], st = createStage(canvas, size, opts);
  try {
    const f = make(st, cast);
    f.update(0); await st.renderer.compileAsync(st.scene, st.camera);
    for (const t of f.warm || [0]) { f.update(t); st.draw(t); }   // the first picture of each part takes longest: before the film starts
    let k = 1, slow = 0;
    return {
      dur: f.dur, cues: f.cues,
      show(t) { f.update(t); st.draw(t); },
      /** A device that cannot keep up gets a coarser picture. */
      pace(ms) { slow = ms > 30 ? slow + 1 : Math.max(0, slow - 1); if (slow > 8 && k > .45) { k *= .72; slow = 0; st.resize(k); } },
      dispose: () => st.dispose(),
    };
  } catch (e) { st.dispose(); throw e; }
}
