// Where the spotlight, the knight and his speech bubble go. Pure geometry, all in viewport pixels.
const PAD = 12, GAP = 14;
const clamp = (x, a, b) => Math.max(a, Math.min(Math.max(a, b), x));

/** The spotlight around a target: a little larger than it, and never past the edge of the screen. */
export function holeFor(r, vw, vh, pad = 8) {
  const x = clamp(r.left - pad, 4, vw - 24), y = clamp(r.top - pad, 4, vh - 24);
  return { x, y, w: clamp(r.right + pad, x + 20, vw - 4) - x, h: clamp(r.bottom + pad, y + 20, vh - 4) - y };
}

/**
 * hole: the spotlight or null. ms: the knight's width. bw, bh: the bubble.
 * Returns { kx, ky (the knight's feet), bx, by (the bubble's corner), side (the knight's side of the bubble), at }.
 */
export function place(hole, { vw, vh, ms, bw, bh }) {
  const mh = ms * 1.19, W = ms + GAP + bw, H = Math.max(bh, mh);
  const fits = {
    above: () => hole.y - 10 - H >= PAD,
    below: () => hole.y + hole.h + 18 + H <= vh - PAD,
    right: () => hole.x + hole.w + 22 + W <= vw - PAD,
    left: () => hole.x - 22 - W >= PAD,
  };
  const at = hole ? ['above', 'below', 'right', 'left'].find(k => fits[k]()) || 'over' : 'middle';
  const cx = hole ? hole.x + hole.w / 2 : vw / 2, cy = hole ? hole.y + Math.min(hole.h, vh) / 2 : vh / 2;
  const x = at === 'right' ? hole.x + hole.w + 22 : at === 'left' ? hole.x - 22 - W : clamp(cx - W / 2, PAD, vw - PAD - W);
  const bottom = { above: () => hole.y - 6, below: () => hole.y + hole.h + 18 + H, over: () => vh - PAD - 8, middle: () => vh / 2 + H / 2 }[at]?.()
    ?? clamp(cy + H / 2, PAD + H, vh - PAD);
  const side = at === 'right' || (at !== 'left' && cx < vw / 2 - 4) ? 'left' : 'right';
  return { at, side, kx: side === 'left' ? x + ms / 2 : x + W - ms / 2, ky: bottom, bx: side === 'left' ? x + ms + GAP : x, by: bottom - bh - (bh < mh ? (mh - bh) / 2 : 0) };
}

/** What scrolls the page: on this site <body> itself, in some browsers the window. */
export const scroller = () => (document.body.scrollHeight > document.body.clientHeight + 1 && document.body.clientHeight <= innerHeight + 1 ? document.body : document.scrollingElement);

/** How far to scroll so that the target and the knight fit on the screen together. 0 for things that do not scroll. */
export function scrollFor(el, H, vh) {
  for (let n = el; n && n !== document.body; n = n.parentElement) if (/fixed|sticky/.test(getComputedStyle(n).position)) return 0;
  const r = el.getBoundingClientRect(), all = r.height + H + 40;
  const top = all < vh - 24 ? (vh - all) / 2 + H + 20 : vh - r.height - 24 > 0 ? vh - r.height - 24 : 24;
  const s = scroller();
  return clamp(s.scrollTop + r.top - top, 0, s.scrollHeight - vh) - s.scrollTop;
}
