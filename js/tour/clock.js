// One animation loop for the whole tour. Every movement is a tween that can be awaited, and all of them can be cut short at once.
export const CUT = Symbol('cut');
export const ease = {
  linear: t => t,
  in: t => t * t,
  out: t => 1 - (1 - t) ** 3,
  io: t => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
};
export const mix = (a, b, t) => a + (b - a) * t;

export function clock(frame) {
  const live = new Set();
  let last = performance.now(), id = 0, on = true;
  const me = { speed: 1, tween, cut, stop };   // speed: below 1 is slow motion
  const tick = now => {
    if (!on) return;
    const dt = Math.min(.05, Math.max(0, now - last) / 1000) * me.speed;   // a tab that was in the background does not jump ahead
    last = now;
    for (const a of [...live]) {
      a.t += dt * 1000;
      const p = Math.min(1, a.t / a.ms);
      a.fn(a.ease(p), p);
      if (p === 1) { live.delete(a); a.done(); }
    }
    frame(dt, now / 1000);
    id = requestAnimationFrame(tick);
  };
  id = requestAnimationFrame(tick);
  function tween(ms, fn = () => {}, e = ease.linear) { return new Promise((done, no) => live.add({ t: 0, ms, fn, ease: e, done, cut: no })); }
  /** Stop every tween where it is; whoever awaits one gets CUT. */
  function cut() { for (const a of live) a.cut(CUT); live.clear(); me.speed = 1; }
  function stop() { on = false; cancelAnimationFrame(id); cut(); }
  return me;
}
