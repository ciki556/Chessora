// The illustrated headers of the Endgames, Vision, Profile, Progress and Streak pages, and the small pictures that go with them.
// A scene is drawn 1:1 in pixels on a wide canvas that is anchored to the right, so a phone sees the right 350 px
// (where everything important stands) and a computer sees the landscape run on to the left.
import { h, pieceImg } from './util.js';
import { picture } from './pictures.js';
import { parsePlacement } from './board.js';
import { stander } from './mascot.js';
import { climb } from './goal.js';

const W = 1200, H = 230;
const f1 = n => +n.toFixed(1);
/** The same "random" numbers every time, so a picture does not change between visits. */
function dice(seed) { let a = seed; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; }
const grad = (id, stops, o = {}) => `<linearGradient id="${id}" x1="0" y1="0" x2="${o.x || 0}" y2="${o.x ? 0 : 1}">${stops.map(([k, c, a = 1]) => `<stop offset="${k}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
const glow = (id, c, a = 1) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
const img = (p, x, y, s, more = '') => `<image href="${pieceImg(p[0], p[1])}" x="${x}" y="${y}" width="${s}" height="${s}" ${more}/>`;
const starry = (n, seed, y1, box = [0, W]) => { const r = dice(seed); let s = ''; for (let i = 0; i < n; i++) s += `<circle cx="${f1(box[0] + r() * (box[1] - box[0]))}" cy="${f1(6 + r() * y1)}" r="${f1(.5 + r() * .8)}" fill="#fff" opacity="${f1(.25 + r() * .45)}"/>`; return s; };

/** Clouds that drift to the right for ever: [x, y, size] each, drawn twice, one canvas apart. secs: time for one round. */
const clouds = (list, fill, opacity, secs) => {
  const one = list.map(([x, y, k]) => `<path transform="translate(${x} ${y}) scale(${k})" d="M-46 12C-56 12 -58 -1 -46 -2C-46 -14 -28 -18 -21 -9C-15 -25 11 -25 15 -9C23 -16 38 -11 37 0C50 -1 52 12 41 12Z"/>`).join('');
  return `<g class="sc-drift" style="--t:${secs}s" fill="${fill}" opacity="${opacity}">${one}<g transform="translate(${-W} 0)">${one}</g></g>`;
};
/** The panel: picture, title, one line below it, and anything that stands in the picture. */
function scene(cls, art, title, sub, ...on) {
  return h('header', { class: 'scene ' + cls },
    h('div', { class: 'scene-art', 'aria-hidden': 'true', html: `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMaxYMax slice">${art}</svg>` }), on,
    h('div', { class: 'scene-t' }, typeof title === 'string' ? h('h1', null, title) : title, sub ? h('p', null, sub) : null));
}
/** The knight in a picture; x, y: where the middle of his base stands on the canvas. */
function knightAt(x, y, opts) {
  const m = stander(opts);
  m.el.classList.add('scene-kn');
  Object.assign(m.el.style, { right: `${W - x - opts.size / 2}px`, bottom: `${H - y}px` });
  return m;
}

// ---------------------------------------------------------------- endgames: the last pieces on the board at sunset
export function endgameScene(sub) {
  const hz = 146, vx = 1052;
  let floor = '';
  const rows = [146, 150, 156, 165, 178, 197, 230], k = y => (y - hz + 5) / (H - hz + 5);
  for (let r = 0; r < rows.length - 1; r++) for (let c = -34; c < 12; c++) if ((r + c) % 2 === 0) {
    const [a, b] = [rows[r], rows[r + 1]], X = (i, y) => f1(vx + i * 96 * k(y));
    floor += `<path d="M${X(c, a)} ${a}H${X(c + 1, a)}L${X(c + 1, b)} ${b}H${X(c, b)}Z"/>`;
  }
  // a piece in the middle of tile c (0 is right of the centre line) of row r, with its shadow; .895 and .57: where its foot is in the image
  const put = (p, size, c, r) => {
    const y = rows[r] + .72 * (rows[r + 1] - rows[r]), x = vx + (c + .5) * 96 * k(y);
    return shade(x, y - size * .03, size * .22, size * .3) + img(p, f1(x - size / 2), f1(y - size * .895), size);
  };
  const twigs = [0, 36, 72, 108, 144].map(a => `<ellipse rx="13" ry="${5 + a / 24}" transform="rotate(${a})"/>`).join('') + '<path d="M-9 -8Q2 -3 8 9M-11 5Q0 -9 11 -4M-3 12Q-5 0 5 -12"/>';
  const weed = `<g class="eg-weed"><g class="eg-hop"><g class="eg-roll" fill="none" stroke="#e2ac68" stroke-width="1.600"><circle r="13" fill="#5a2d16" fill-opacity=".75" stroke="none"/>${twigs}</g></g><ellipse cy="15" rx="12" ry="2.500" fill="#1b0d18" opacity=".4"/></g>`;
  const shade = (x, y, w, l) => `<path d="M${x - w} ${y}L${x + w} ${y}L${x + w + (x - vx) * .5 + 5} ${y + l}L${x - w + (x - vx) * .5 - 5} ${y + l}Z" fill="#1b0d18" opacity=".45"/>`;
  return scene('sc-eg', `<defs>${grad('eg-sky', [[0, '#251735'], [.45, '#6d2c48'], [.8, '#d8643a'], [1, '#f7b25a']])}${glow('eg-glow', '#ffd98a', .9)}${grad('eg-fl', [[0, '#e89a58'], [1, '#a85a3c']])}${grad('eg-dk', [[0, '#7a3233'], [1, '#2c1524']])}</defs>
    <rect width="${W}" height="${hz}" fill="url(#eg-sky)"/>${starry(46, 11, 60)}
    <circle cx="${vx}" cy="${hz}" r="150" fill="url(#eg-glow)"/><circle cx="${vx}" cy="${hz - 6}" r="43" fill="#ffe2a0"/>
    ${clouds([[930, 104, .8], [1140, 88, 1], [640, 96, 1.2], [380, 80, .9], [130, 100, 1.1]], '#f7ae72', .5, 110)}
    <path d="M0 ${hz}V128Q90 112 190 126T390 120T600 130T790 122T930 134T${vx - 40} ${hz}ZM${vx + 40} ${hz}Q1110 128 1160 130T${W} 124V${hz}Z" fill="#5a2540"/>
    <rect y="${hz}" width="${W}" height="${H - hz}" fill="url(#eg-fl)"/><g fill="url(#eg-dk)" opacity=".85">${floor}</g>
    ${put('bK', 46, -5, 3)}${put('wP', 62, -2, 4)}${weed}${put('wK', 112, 0, 5)}`, 'Endgame Trainer', sub);
}

// ---------------------------------------------------------------- vision: an eye with a chessboard for an iris
export function visionScene(sub) {
  const cx = 1046, cy = 148, R = 52;
  let iris = '';
  // the board bulges like a lens: lines are spread by a sine
  const N = 8, P = i => R * 1.02 * Math.sin(((i / N) * 2 - 1) * Math.PI / 2 * .92) / Math.sin(Math.PI / 2 * .92);
  for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) if ((a + b) % 2) iris += `<rect x="${f1(cx + P(a))}" y="${f1(cy + P(b))}" width="${f1(P(a + 1) - P(a))}" height="${f1(P(b + 1) - P(b))}"/>`;
  const eye = `M${cx - 134} ${cy + 6}Q${cx - 62} ${cy - 72} ${cx + 8} ${cy - 70}Q${cx + 84} ${cy - 66} ${cx + 134} ${cy - 2}Q${cx + 70} ${cy + 64} ${cx} ${cy + 64}Q${cx - 72} ${cy + 62} ${cx - 134} ${cy + 6}Z`;
  const r = dice(29), names = [];
  for (let i = 0; i < 30; i++) names.push(`<text x="${f1(20 + r() * 800)}" y="${f1(30 + r() * 190)}" font-size="${f1(12 + r() * 16)}" opacity="${f1(.12 + r() * .3)}">${'abcdefgh'[Math.floor(r() * 8)]}${1 + Math.floor(r() * 8)}</text>`);
  const near = [[868, 126, 15, 'c6'], [1176, 60, 17, 'g7'], [880, 212, 19, 'd4'], [1158, 206, 15, 'f3'], [1142, 30, 12, 'b2']].map(([x, y, s, t]) => `<text x="${x}" y="${y}" font-size="${s}" opacity=".5">${t}</text>`).join('');
  return scene('sc-vi', `<defs>${grad('vi-bg', [[0, '#0b1c33'], [.6, '#123f55'], [1, '#1d6a6b']])}${glow('vi-gl', '#6fe0cf', .55)}${grad('vi-wh', [[0, '#b9d6d6'], [.35, '#f4fbf6'], [1, '#cfe6e0']])}<radialGradient id="vi-ir"><stop offset=".3" stop-color="#ffd27a"/><stop offset=".72" stop-color="#ef9440"/><stop offset="1" stop-color="#7c3413"/></radialGradient><clipPath id="vi-c"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath><clipPath id="vi-e"><path d="${eye}"/></clipPath></defs>
    <rect width="${W}" height="${H}" fill="url(#vi-bg)"/><circle cx="${cx}" cy="${cy}" r="210" fill="url(#vi-gl)"/>
    <g fill="#bff3e8" font-family="var(--font)" font-weight="700">${names.join('')}${near}</g>
    <g class="vi-eye"><path d="${eye}" fill="url(#vi-wh)"/><g clip-path="url(#vi-e)"><g class="vi-look"><circle cx="${cx}" cy="${cy}" r="${R + 4}" fill="#4d1f0c"/><circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#vi-ir)"/><g clip-path="url(#vi-c)" fill="#5d2410" opacity=".62">${iris}</g>
      <circle cx="${cx}" cy="${cy}" r="27" fill="#140d14"/>${img('wN', cx - 19, cy - 21, 38)}<ellipse cx="${cx + 25}" cy="${cy - 27}" rx="10" ry="7" fill="#fff" opacity=".9"/><circle cx="${cx - 27}" cy="${cy + 25}" r="4" fill="#fff" opacity=".55"/></g>
      <path d="${eye}" fill="none" stroke="#0b1c33" stroke-opacity=".28" stroke-width="18" transform="translate(0 -3)"/></g>
      <path d="${eye}" fill="none" stroke="#08131f" stroke-width="5" stroke-linejoin="round"/>
      <g stroke="#08131f" stroke-width="5" stroke-linecap="round"><path d="M${cx - 92} ${cy - 34}l-13 -11M${cx - 48} ${cy - 60}l-7 -13M${cx + 8} ${cy - 70}l1 -14M${cx + 60} ${cy - 55}l8 -13M${cx + 101} ${cy - 30}l13 -10"/></g></g>`, 'Board Vision', sub);
}

// ---------------------------------------------------------------- profile: your knight in front of the back rank, under the lamp
export function profileScene(title, sub, face) {
  const row = [...'RNBQKBNR'].map((p, i) => img('w' + p, 846 + i * 44 - 5, 128, 56)).join('') + [...'PRBQKNRPBNQPRB'].map((p, i) => img('w' + p, 796 - i * 58, 132, 50, 'opacity=".5"')).join('');
  return scene('sc-pr', `<defs>${grad('pr-bg', [[0, '#0f2b24'], [1, '#1d5a48']])}${grad('pr-l', [[0, '#ffe7a8', .5], [1, '#ffe7a8', 0]])}${grad('pr-t', [[0, '#7a4a28'], [1, '#43240f']])}${glow('pr-g', '#ffe7a8', .5)}<pattern id="pr-p" width="44" height="44" patternUnits="userSpaceOnUse"><path d="M22 4L40 22L22 40L4 22Z" fill="none" stroke="#fff" stroke-opacity=".06" stroke-width="1.500"/></pattern></defs>
    <rect width="${W}" height="${H}" fill="url(#pr-bg)"/><rect width="${W}" height="${H}" fill="url(#pr-p)"/>
    <path class="pr-lamp" d="M1092 0H1132L1212 196H1012Z" fill="url(#pr-l)"/>
    <rect y="184" width="${W}" height="46" fill="url(#pr-t)"/><rect y="184" width="${W}" height="3" fill="#a87444"/><ellipse class="pr-lamp" cx="1112" cy="208" rx="92" ry="17" fill="url(#pr-g)"/>
    <g style="filter:brightness(.5) sepia(.5) hue-rotate(70deg)">${row}</g><ellipse cx="1112" cy="214" rx="46" ry="6" fill="#1a0d05" opacity=".5"/>`, title, sub, knightAt(1112, 216, { size: 92, face }).el);
}

// ---------------------------------------------------------------- progress: the climb to the rating goal (without one: to the next hundred)
export function progressScene(rating) {
  // the path from the foot (0) to the summit (the goal)
  const path = [[880, 212], [952, 196], [918, 178], [1000, 160], [978, 143], [1046, 120], [1036, 103], [1082, 78]];
  const { to, left: togo, share: t } = rating == null ? { share: 0 } : climb(rating);
  const seg = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1])), all = seg.reduce((a, b) => a + b, 0);
  let left = t * all, i = 0;
  while (i < seg.length - 1 && left > seg[i]) left -= seg[i++];
  const q = Math.min(1, left / seg[i]), at = [path[i][0] + (path[i + 1][0] - path[i][0]) * q, path[i][1] + (path[i + 1][1] - path[i][1]) * q];
  const line = pts => pts.map((p, k) => `${k ? 'L' : 'M'}${f1(p[0])} ${f1(p[1])}`).join('');
  return scene('sc-pg', `<defs>${grad('pg-sky', [[0, '#1c2b56'], [.55, '#6b5b95'], [1, '#f2a98a']])}${grad('pg-m', [[0, '#5a5f93'], [1, '#2a3560']])}${grad('pg-m2', [[0, '#343c70'], [1, '#141b3a']])}${glow('pg-s', '#ffd9b0', .9)}</defs>
    <rect width="${W}" height="${H}" fill="url(#pg-sky)"/>${starry(50, 5, 70)}<circle cx="900" cy="190" r="150" fill="url(#pg-s)"/>
    ${clouds([[880, 112, .8], [1160, 84, 1], [610, 70, 1.3], [330, 52, 1], [90, 88, 1.2]], '#ffe3dc', .34, 95)}
    <path d="M0 230V150L70 110L130 146L220 84L310 150L380 118L470 164L560 96L660 160L730 120L820 172L900 128L960 170L1040 110L1200 150V230Z" fill="#8a7fb4" opacity=".55"/>
    <path d="M0 230V190L110 150L200 188L330 128L450 192L540 160L650 196L770 142L880 200L980 168L1200 190V230Z" fill="url(#pg-m)"/>
    <path d="M800 230L856 214L900 176L930 170L972 134L1000 128L1040 84L1088 58L1120 92L1142 98L1176 140L1200 152V230Z" fill="url(#pg-m2)"/>
    <path d="M1040 84L1088 58L1120 92L1106 96L1094 86L1082 100L1070 90L1056 98Z" fill="#f3eefb"/><path d="M1088 58L1120 92L1142 98L1176 140L1200 152V230H1116L1096 150Z" fill="#0c122b" opacity=".45"/>
    <path d="${line(path)}" fill="none" stroke="#fff" stroke-opacity=".42" stroke-width="3" stroke-dasharray="1 7" stroke-linecap="round" stroke-linejoin="round"/>
    ${rating == null ? '' : `<path d="${line([...path.slice(0, i + 1), at])}" fill="none" stroke="#ffb35c" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`}
    <path d="M1088 60V18" stroke="#f6efe5" stroke-width="3" stroke-linecap="round"/><path class="pg-flag" d="M1089 18H1150L1140 30L1150 42H1089Z" fill="#e2622a"/>
    <text x="1114" y="35.500" text-anchor="middle" font-size="14" font-weight="800" fill="#fff" font-family="var(--font)">${rating == null ? '♞' : to}</text>
    <path d="M0 230V216Q200 200 420 214T860 218T1200 208V230Z" fill="#0d1330"/>`,
  'Progress', rating == null ? 'Link an account to climb' : togo ? `${togo} points to ${to}` : `You reached ${to}`, knightAt(at[0], at[1] + 3, { size: 40, face: 'happy', flip: true, hop: false }).el);
}

// ---------------------------------------------------------------- streak: a camp fire that grows; one star for every day trained
const BURN = 5 * 60e3;   // the fire goes out when the page has been open this long; opening the page again lights it
export function streakScene(s, title, sub) {
  const n = Math.min(s.total, 120), r = dice(77), spots = [];
  // stars keep their distance from each other; the first ones stand where a phone shows them
  for (let k = 0; k < n; k++) for (let tries = 0; tries < 40; tries++) {
    const far = k >= 40 ? 0 : 862, p = [far + r() * (1188 - far), 12 + r() * (k < 40 ? 116 : 130)];
    if (p[1] < 106 && p[0] < 1120 && p[0] > 840) continue;   // the words stand here on a phone
    if (spots.every(o => Math.hypot(o[0] - p[0], o[1] - p[1]) > 15)) { spots.push(p); break; }
  }
  const star = ([x, y], k) => { const a = 5 + r() * 2.5, b = a * .26; return `<path class="st-star" style="--d:${(k % 7) * .5}s" d="M${f1(x)} ${f1(y - a)}L${f1(x + b)} ${f1(y - b)}L${f1(x + a)} ${f1(y)}L${f1(x + b)} ${f1(y + b)}L${f1(x)} ${f1(y + a)}L${f1(x - b)} ${f1(y + b)}L${f1(x - a)} ${f1(y)}L${f1(x - b)} ${f1(y - b)}Z"/>`; };
  const pine = (x, y, k) => `<path d="M${x} ${y - 58 * k}L${x + 15 * k} ${y - 34 * k}H${x + 9 * k}L${x + 21 * k} ${y - 14 * k}H${x + 4 * k}V${y}H${x - 4 * k}V${y - 14 * k}H${x - 21 * k}L${x - 9 * k} ${y - 34 * k}H${x - 15 * k}Z"/>`;
  const size = s.now ? Math.min(1.45, .72 + Math.log2(1 + s.now) * .11) : 0, fx = 984, fy = 206;
  const F = 'M1 -78C5 -56 -8 -46 -19 -33C-29 -21 -33 -12 -33 -1C-33 14 -19 22 0 22S33 14 33 -2C33 -18 25 -30 20 -40C17 -32 14 -28 9 -26C12 -44 9 -64 1 -78Z';
  const fire = size ? `<g transform="translate(${fx} ${fy - 16}) scale(${f1(size * 10) / 10})"><g class="st-fire"><path d="${F}" fill="#ef5a1c"/><path d="${F}" transform="translate(0 6) scale(.68)" fill="#ff9a2e"/><path d="${F}" transform="translate(0 12) scale(.38)" fill="#ffe08a"/></g></g>` : '';
  const sparks = size ? [[-12, 0], [9, .9], [-3, 1.7], [15, 2.4], [-18, 3.1]].map(([x, d]) => `<circle class="st-spark" style="--d:${-d}s;--x:${x * 1.3}px" cx="${fx + x}" cy="${fy - 34}" r="1.900" fill="#ffc46a"/>`).join('') : '';
  const smoke = `<g class="st-smoke" fill="none" stroke="#cfd5e6" stroke-width="4" stroke-linecap="round"><path d="M${fx - 6} 190q-9 -13 0 -25t2 -25"/><path style="--d:-2.200s" d="M${fx + 7} 192q8 -12 0 -23t-1 -22"/></g>`;
  const kn = knightAt(1096, 214, { size: 78, face: s.today ? 'happy' : s.now ? 'worried' : 'sleep' });
  const el = scene('sc-st', `<defs>${grad('st-sky', [[0, '#0a1027'], [.7, '#1f2a55'], [1, '#3d3a6b']])}${glow('st-gl', '#ff9a3c', .75)}</defs>
    <rect width="${W}" height="${H}" fill="url(#st-sky)"/>${starry(90, 3, 150)}<g fill="#ffe3a0">${spots.map(star).join('')}</g>
    ${clouds([[900, 120, .9], [1150, 100, 1.1], [560, 60, 1.3], [250, 96, 1]], '#5a6aa8', .3, 130)}
    <path d="M0 230V176Q150 140 330 168T700 158T960 172T1200 150V230Z" fill="#182147"/>
    <g fill="#0f1733">${[[30, 196, 1.3], [84, 200, 1], [170, 198, 1.5], [260, 200, 1.1], [350, 198, 1.4], [450, 200, 1], [530, 198, 1.5], [620, 200, 1.2], [700, 198, 1.5], [776, 200, 1.1], [842, 198, 1.4], [884, 200, .95], [1168, 200, 1.5], [1196, 200, 1.1]].map(p => pine(...p)).join('')}</g>
    <path d="M0 230V200Q300 184 620 198T1200 194V230Z" fill="#0b1026"/>
    ${smoke}<g class="st-burn">${size ? `<circle class="st-glow" cx="${fx}" cy="${fy - 26}" r="${Math.round(105 * size)}" fill="url(#st-gl)"/>` : ''}${fire}${sparks}</g>
    <g stroke-linecap="round" stroke-width="11"><path d="M${fx - 33} ${fy + 8}L${fx + 31} ${fy - 6}" stroke="#5d3317"/><path d="M${fx + 33} ${fy + 8}L${fx - 31} ${fy - 6}" stroke="#7d4a24"/></g><g fill="#e2b57d"><circle cx="${fx + 34}" cy="${fy + 8}" r="4"/><circle cx="${fx - 34}" cy="${fy + 8}" r="4"/></g>`,
  title, sub, kn.el);
  if (!size) el.classList.add('out');
  else setTimeout(() => { if (el.isConnected) { el.classList.add('out'); kn.face('sleep'); } }, BURN);
  return el;
}

/** A second layer of the picture, in front of the knights. */
const front = art => h('div', { class: 'scene-art front', 'aria-hidden': 'true', html: `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMaxYMax slice">${art}</svg>` });

// ---------------------------------------------------------------- blunder check: a hanging queen, and somebody hungry below
export function blunderScene(sub) {
  const qx = 1096, tooth = (x, y, d) => `<path d="M${x} ${y}l4 ${d * 8}l4 ${-d * 8}Z"/>`;
  const reeds = [[868, 1], [876, 1.3], [1168, 1.2], [1180, .9], [1190, 1.4], [700, 1.2], [712, .9], [420, 1.3], [434, 1], [180, 1.1]].map(([x, k]) => `<path d="M${x} 214q${-3 * k} ${-26 * k} ${2 * k} ${-50 * k}" fill="none" stroke="#2c2a24" stroke-width="2.500"/><rect x="${x - 1.5}" y="${214 - 62 * k}" width="6" height="${17 * k}" rx="3" fill="#6b3a22"/>`).join('');
  const tree = (x, k) => `<path transform="translate(${x} 178) scale(${k})" d="M-7 0L-4 -60L-30 -92L-26 -95L-3 -76L-2 -120L3 -120L4 -82L28 -104L32 -100L6 -66L9 0Z"/>`;
  const croc = `<path d="M-96 16Q-84 -4 -62 -6L-56 -13L-49 -7L-42 -15L-35 -8L-27 -15L-20 -8L-8 -14L6 16Z" fill="#4c7a3c"/>
    <path d="M-12 -2L66 -3Q75 2 66 9L-12 18Z" fill="#5f9148"/><g fill="#fffbe9">${[22, 32, 42, 52].map(x => tooth(x, -2, -1)).join('')}</g>
    <g class="bl-jaw"><path d="M-14 4Q-18 -20 0 -21Q12 -22 16 -13L58 -12Q74 -14 73 -4L70 0L-6 5Z" fill="#5f9148"/><path d="M4 1L70 -1L66 4L0 7Z" fill="#a83a3f"/><g fill="#fffbe9">${[24, 34, 44, 54, 62].map(x => tooth(x, 1, 1)).join('')}</g><circle cx="3" cy="-15" r="6.500" fill="#ffe06a"/><ellipse cx="4.500" cy="-15" rx="1.800" ry="5" fill="#1a1a12"/><circle cx="66" cy="-10" r="1.800" fill="#2e4a24"/></g>`;
  return scene('sc-bl', `<defs>${grad('bl-sky', [[0, '#2a0f1f'], [.55, '#7b2233'], [1, '#d9644a']])}${grad('bl-w', [[0, '#7a3a44'], [.25, '#2b4a48'], [1, '#12282b']])}${glow('bl-m', '#ffd9a8', .6)}<clipPath id="bl-c"><rect x="900" y="50" width="300" height="180"/></clipPath></defs>
    <rect width="${W}" height="182" fill="url(#bl-sky)"/><circle cx="986" cy="128" r="110" fill="url(#bl-m)"/><circle cx="986" cy="128" r="27" fill="#ffe3b8"/>
    ${clouds([[900, 96, .8], [1130, 120, .9], [600, 80, 1.2], [260, 98, 1]], '#f0a08c', .28, 120)}
    <g fill="#3f1626" opacity=".85">${tree(1000, .7)}${tree(1160, .8)}${tree(760, 1)}${tree(620, .8)}${tree(520, 1.1)}${tree(330, .9)}${tree(120, 1.1)}<path d="M0 184V170Q300 158 620 172T1200 166V184Z"/></g>
    <rect y="180" width="${W}" height="50" fill="url(#bl-w)"/><path d="M944 196H1028M1120 190H1176M1010 222H1090M640 200H760M330 212H470M120 196H200" stroke="#ffc9a0" stroke-opacity=".3" stroke-width="2" stroke-linecap="round"/>
    <g clip-path="url(#bl-c)"><g class="bl-yank"><g class="bl-swing" style="transform-origin:${qx}px 48px"><path d="M${qx} 20V98" stroke="#e0b077" stroke-width="3.500"/><path d="M${qx} 20V98" stroke="#8a5a2c" stroke-width="3.500" stroke-dasharray="2 4"/><path d="M${qx - 9} 98q9 -9 18 0t-18 0" fill="none" stroke="#e0b077" stroke-width="3.500"/>${img('wQ', qx - 34, 87, 68)}</g></g></g>
    <path d="M1200 26Q1140 40 ${qx + 20} 43T1066 50L1068 57Q1100 56 1130 55T1200 58Z" fill="#241016"/><path d="M1136 50L1112 24L1118 22L1150 46Z" fill="#241016"/><g fill="#5d7a35"><ellipse cx="1110" cy="24" rx="13" ry="6" transform="rotate(-24 1110 24)"/><ellipse cx="1124" cy="18" rx="12" ry="6" transform="rotate(20 1124 18)"/><ellipse cx="1066" cy="52" rx="11" ry="5" transform="rotate(-14 1066 52)"/></g>
    <g transform="translate(1046 194)"><g class="bl-croc">${croc}</g></g>
    <path d="M0 230V206Q60 200 120 206T240 206T360 206T480 206T600 206T720 206T840 206T960 206T1080 206T1200 206V230Z" fill="#17353a"/><path class="bl-wave" d="M940 210q14 -5 28 0t28 0t28 0t28 0t28 0t28 0t28 0" fill="none" stroke="#7fb3a6" stroke-opacity=".45" stroke-width="2"/>
    ${reeds}<path d="M760 230Q800 192 880 192Q936 193 958 230Z" fill="#2f3a22"/><path d="M776 214Q820 190 882 191Q930 192 948 212" fill="none" stroke="#6f8a3c" stroke-width="5" stroke-linecap="round"/>`,
  'Blunder Check', sub, knightAt(906, 198, { size: 58, face: 'worried', flip: true, hop: false }).el);
}

// ---------------------------------------------------------------- calculation gym: the knight does his squats
export function gymScene(sub) {
  const x = 1050;
  const bell = (bx, by, k, c) => `<g transform="translate(${bx} ${by}) scale(${k})"><rect x="-12" y="-3" width="24" height="6" fill="#aab2c4"/><rect x="-22" y="-11" width="11" height="22" rx="3" fill="${c}"/><rect x="11" y="-11" width="11" height="22" rx="3" fill="${c}"/></g>`;
  const rack = rx => `<g transform="translate(${rx} 0)"><path d="M6 206V134M98 206V134" stroke="#171b28" stroke-width="7"/><path d="M0 160H104M0 192H104" stroke="#2c3347" stroke-width="7"/>${bell(28, 146, .9, '#e2483d')}${bell(76, 146, .9, '#2f7de1')}${bell(28, 178, 1, '#f2b632')}${bell(76, 178, 1, '#3aa862')}</g>`;
  const lamp = lx => `<path d="M${lx} 0V14" stroke="#171b28" stroke-width="3"/><path d="M${lx - 20} 25Q${lx - 16} 12 ${lx} 12T${lx + 20} 25Z" fill="#171b28"/><path d="M${lx - 19} 26H${lx + 19}L${lx + 92} 206H${lx - 92}Z" fill="url(#gy-l)"/>`;
  return scene('sc-gy', `<defs>${grad('gy-w', [[0, '#26344d'], [1, '#4a6280']])}${grad('gy-f', [[0, '#3b3f4d'], [1, '#1d202b']])}${grad('gy-l', [[0, '#fff0b8', .34], [1, '#fff0b8', 0]])}<pattern id="gy-b" width="48" height="24" patternUnits="userSpaceOnUse"><path d="M0 .500H48M0 12.500H48M12 0V12M36 12V24" stroke="#0e1524" stroke-opacity=".28" fill="none"/></pattern><pattern id="gy-h" width="28" height="10" patternUnits="userSpaceOnUse"><rect width="28" height="10" fill="#f2b632"/><path d="M0 10L10 0H24L14 10Z" fill="#1c1e28"/></pattern></defs>
    <rect width="${W}" height="206" fill="url(#gy-w)"/><rect width="${W}" height="206" fill="url(#gy-b)"/><rect y="118" width="${W}" height="10" fill="url(#gy-h)"/>
    ${lamp(x)}${lamp(640)}${lamp(240)}
    <rect y="204" width="${W}" height="26" fill="url(#gy-f)"/><rect y="204" width="${W}" height="2" fill="#8c94a8" opacity=".5"/>
    ${rack(850)}${rack(520)}${rack(390)}${rack(60)}
    <g><circle cx="1168" cy="44" r="19" fill="#f6efe5" stroke="#171b28" stroke-width="4"/><path d="M1168 44V34" stroke="#171b28" stroke-width="3" stroke-linecap="round"/><path class="gy-hand" style="transform-origin:1168px 44px" d="M1168 48V29" stroke="#e2483d" stroke-width="1.800" stroke-linecap="round"/></g>
    <g class="gy-bag" style="transform-origin:1166px 66px"><path d="M1166 66V92" stroke="#171b28" stroke-width="3" stroke-dasharray="4 2"/><rect x="1150" y="90" width="32" height="74" rx="13" fill="#b5352e"/><rect x="1150" y="106" width="32" height="6" fill="#7f211d"/>${img('wP', 1153, 113, 26)}</g>
    <rect x="${x - 62}" y="208" width="124" height="9" rx="3" fill="#14161f"/>`,
  'Calculation Gym', sub, Object.assign(knightAt(x, 210, { size: 84, face: 'happy', hop: false }).el, { className: 'mascot kn scene-kn gy-squat' }),
  front(`<g fill="#9fdcff"><path class="gy-drop" d="M1004 126q5 8 0 11q-5 -3 0 -11Z"/><path class="gy-drop" style="--d:-1.300s" d="M1098 122q5 8 0 11q-5 -3 0 -11Z"/></g>`));
}

// ---------------------------------------------------------------- puzzles: twelve solved puzzles finish a jigsaw, then the next piece begins
export function puzzleScene(solved, sub) {
  const S = 42, X0 = 1014, Y0 = 84, C = 4, R = 3, all = C * R, placed = solved && solved % all === 0 ? all : solved % all;
  const round = Math.floor(Math.max(0, solved - 1) / all) % 6, r = dice(41 + round), side = {};
  const s = k => (side[k] ||= r() > .5 ? 1 : -1);
  const edge = (a, b, k) => { const p = (t, d) => `${f1(a[0] + (b[0] - a[0]) * t + (b[1] - a[1]) * d * k)} ${f1(a[1] + (b[1] - a[1]) * t - (b[0] - a[0]) * d * k)}`; return k ? `L${p(.4, 0)}C${p(.4, .05)} ${p(.3, .08)} ${p(.3, .15)}C${p(.3, .29)} ${p(.7, .29)} ${p(.7, .15)}C${p(.7, .08)} ${p(.6, .05)} ${p(.6, 0)}L${p(1, 0)}` : `L${p(1, 0)}`; };
  const shape = (c, w) => { const a = [X0 + c * S, Y0 + w * S], b = [a[0] + S, a[1]], d = [a[0] + S, a[1] + S], e = [a[0], a[1] + S]; return `M${a[0]} ${a[1]}${edge(a, b, w ? s(`h${c}${w}`) : 0)}${edge(b, d, c < C - 1 ? s(`v${c + 1}${w}`) : 0)}${edge(d, e, w < R - 1 ? -s(`h${c}${w + 1}`) : 0)}${edge(e, a, c ? -s(`v${c}${w}`) : 0)}Z`; };
  // the order in which the pieces are laid: mixed, but the same every time
  const order = Array.from({ length: all }, (_, i) => i); for (let i = all - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  let defs = '', laid = '', next = '';
  order.forEach((i, k) => {
    const c = i % C, w = Math.floor(i / C), d = shape(c, w);
    defs += `<clipPath id="pu-${i}"><path d="${d}"/></clipPath>`;
    if (k > placed) return;
    const piece = `<g clip-path="url(#pu-${i})"><rect x="${X0 - 15 + c * S}" y="${Y0 - 15 + w * S}" width="${S + 30}" height="${S + 30}" fill="${(c + w) % 2 ? '#b86f4a' : '#f3dcb0'}"/>${img(['wN', 'wB', 'wR', 'wQ', 'wK', 'wP'][round], X0 + 13, Y0 - 8, 142)}</g><path d="${d}" fill="none" stroke="#3a1746" stroke-width="1.800"/>`;
    if (k < placed) laid += piece; else next = `<g class="pu-next" style="--x:${c ? -1 : 1};--y:${w ? -1 : 1}">${piece}<path d="${d}" fill="none" stroke="#ffd35c" stroke-width="2.500"/></g>`;
  });
  const loose = [[1192, 40, .44, -28, '#8fd7ff'], [720, 70, .8, 12, '#8fd7ff'], [560, 160, .7, -30, '#ff9ecb'], [400, 80, .9, 40, '#ffd35c'], [230, 170, .7, 8, '#8fd7ff'], [90, 110, .8, -18, '#ff9ecb'], [780, 180, .55, 64, '#ffd35c']]
    .map(([x, y, k, a, c], i) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})"><path class="pu-float" style="--d:${-i * 1.1}s" d="M-22 -22H-6C-10 -36 10 -36 6 -22H22V-6C36 -10 36 10 22 6V22H-22V6C-8 10 -8 -10 -22 -6Z" fill="${c}" opacity=".6"/></g>`).join('');
  const kn = knightAt(928, 218, { size: 80, face: placed === all ? 'happy' : 'dizzy', flip: true, hop: false });
  if (placed < all) kn.el.classList.add('pu-sway');
  return scene('sc-pu', `<defs>${grad('pu-bg', [[0, '#2d1457'], [.6, '#7a2c86'], [1, '#d4568a']])}${glow('pu-g', '#ffc6e6', .5)}${defs}</defs>
    <rect width="${W}" height="${H}" fill="url(#pu-bg)"/><circle cx="1094" cy="140" r="170" fill="url(#pu-g)"/>${loose}
    <rect x="${X0 - 8}" y="${Y0 - 8}" width="${C * S + 16}" height="${R * S + 16}" rx="10" fill="#2a0f3f" opacity=".6"/><g fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="1.500" stroke-dasharray="4 4">${order.map(i => `<path d="${shape(i % C, Math.floor(i / C))}"/>`).join('')}</g>
    ${laid}${next}<path d="M0 230V216H${W}V230Z" fill="#26103a" opacity=".55"/>`,
  'Puzzles', sub, kn.el,
  placed === all ? null : front([[902, 112, 25, '#ffd35c', 0, -16], [930, 106, 31, '#fff', 1.1, 3], [956, 114, 23, '#8fe6ff', 2.2, 18]]
    .map(([x, y, z, c, d, a]) => `<g transform="translate(${x} ${y}) rotate(${a})"><text class="pu-q" style="--d:${-d}s" text-anchor="middle" font-family="var(--font)" font-weight="900" font-size="${z}" fill="${c}" stroke="#2d1457" stroke-width="4" stroke-linejoin="round" paint-order="stroke">?</text></g>`).join('')));
}

// ---------------------------------------------------------------- sparring: your knight against the dark one
export function sparScene(sub) {
  const r = dice(19); let crowd = '', flashes = '';
  for (let row = 0; row < 3; row++) for (let i = 0; i < 48; i++) { const x = i * 26 + (row % 2) * 13 + r() * 5, y = 106 + row * 19 + r() * 5; crowd += `<path d="M${f1(x - 11)} ${f1(y + 34)}Q${f1(x - 10)} ${f1(y + 11)} ${f1(x)} ${f1(y + 10)}T${f1(x + 11)} ${f1(y + 34)}Z" fill="${['#1f2140', '#191a34', '#131428'][row]}"/><circle cx="${f1(x)}" cy="${f1(y + 4)}" r="7" fill="${['#1f2140', '#191a34', '#131428'][row]}"/>`; }
  for (const [x, y, d] of [[884, 116, 0], [1010, 108, 1.3], [1150, 122, 2.4], [1074, 126, 3.5], [700, 112, .8], [480, 124, 2], [250, 114, 3]]) flashes += `<path class="sp-flash" style="--d:${-d}s" d="M${x} ${y - 11}l2.500 8.500l8.500 2.500l-8.500 2.500l-2.500 8.500l-2.500 -8.500l-8.500 -2.500l8.500 -2.500Z" fill="#fff"/>`;
  const beam = (x, a, c, d) => `<path class="sp-beam" style="transform-origin:${x}px -10px;--a:${a}deg;--d:${d}s" d="M${x - 5} -10H${x + 5}L${x + 62} 240H${x - 62}Z" fill="${c}"/>`;
  const rope = (y, c) => `<path d="M${W} ${y}H0" stroke="${c}" stroke-width="4.500"/><path d="M${W} ${y - 1.2}H0" stroke="#fff" stroke-opacity=".35" stroke-width="1"/>`;
  const post = (x, c) => `<rect x="${x - 6}" y="112" width="12" height="90" rx="4" fill="${c}"/><rect x="${x - 6}" y="112" width="4" height="90" rx="2" fill="#fff" opacity=".25"/>`;
  const glove = (c, dk) => `<path d="M-15 -9Q-13 -18 1 -18Q18 -18 18 -2Q18 14 2 14H-13Z" fill="${c}" stroke="#1a0c14" stroke-width="2"/><path d="M-9 -7Q0 -13 6 -5Q7 3 -4 3" fill="none" stroke="${dk}" stroke-width="3" stroke-linecap="round"/><rect x="-24" y="-10" width="11" height="24" rx="3" fill="#f6efe5" stroke="#1a0c14" stroke-width="2"/>`;
  const me = knightAt(970, 212, { size: 80, face: 'calm', flip: true, hop: false }).el, foe = knightAt(1114, 212, { size: 80, face: 'calm', hop: false }).el;
  me.classList.add('sp-me'); foe.classList.add('sp-foe');
  return scene('sc-sp', `<defs>${grad('sp-bg', [[0, '#0b0d22'], [1, '#34276a']])}${grad('sp-fl', [[0, '#dfe6f2'], [1, '#9fb0cc']])}</defs>
    <rect width="${W}" height="${H}" fill="url(#sp-bg)"/>${crowd}<g opacity=".2">${beam(900, 14, '#ff6b7d', 0)}${beam(1170, -14, '#6db4ff', 2)}${beam(1040, 7, '#fff3c4', 3.2)}${beam(600, 12, '#ff6b7d', 1)}${beam(260, -10, '#6db4ff', 2.500)}</g>${flashes}
    ${rope(134, '#e2394a')}${rope(154, '#f4f1ea')}${rope(174, '#2f7de1')}${post(862, '#e2394a')}${post(1188, '#2f7de1')}${post(500, '#f4f1ea')}${post(140, '#e2394a')}
    <path d="M0 194H${W}V230H0Z" fill="url(#sp-fl)"/><path d="M0 222H${W}V230H0Z" fill="#c22b3c"/><path d="M0 194H${W}" stroke="#fff" stroke-width="2"/><g fill="#1b2346" opacity=".25"><ellipse cx="970" cy="211" rx="46" ry="5"/><ellipse cx="1114" cy="211" rx="46" ry="5"/></g>`,
  'Sparring', sub, me, foe,
  front(`<g transform="translate(1004 186)"><g class="sp-jab1">${glove('#e2394a', '#8e1726')}</g></g><g transform="translate(1080 186) scale(-1 1)"><g class="sp-jab2">${glove('#2f7de1', '#174a94')}</g></g>
    <g transform="translate(1056 132)"><g class="sp-pow"><path d="M0 -25L7 -11L21 -17L16 -3L29 4L14 9L17 23L4 15L-6 26L-9 12L-25 14L-16 2L-27 -9L-11 -9Z" fill="#ffd23f" stroke="#e2394a" stroke-width="3" stroke-linejoin="round"/></g></g>`));
}

// ---------------------------------------------------------------- the coach, version A: a player at the board in red smoke
export function coachPhotoScene(sub) {
  const P = {
    p: 'M-9 0Q-10 -5 -5 -7Q-4 -14 -3 -17H-6V-20H-3.500A6 6 0 1 1 3.500 -20H6V-17H3Q4 -14 5 -7Q10 -5 9 0Z',
    r: 'M-10 0Q-11 -6 -6 -8L-5 -24H-8V-35H-4V-31H-2V-35H2V-31H4V-35H8V-24H5L6 -8Q11 -6 10 0Z',
    b: 'M-10 0Q-11 -6 -5 -8L-3 -23H-6V-26H-4Q-8 -34 0 -42Q8 -34 4 -26H6V-23H3L5 -8Q11 -6 10 0Z',
    q: 'M-11 0Q-12 -7 -6 -9L-3 -31H-7V-34H-4L-8 -46L-3 -42L0 -49L3 -42L8 -46L4 -34H7V-31H3L6 -9Q12 -7 11 0Z',
    k: 'M-11 0Q-12 -7 -6 -9L-3 -32H-7V-35H-4L-7 -46H-2V-49H-5V-53H-2V-57H2V-53H5V-49H2V-46H7L4 -35H7V-32H3L6 -9Q12 -7 11 0Z',
  };
  const set = (list, y, k, c, e) => list.map(([t, x]) => `<path transform="translate(${x} ${y}) scale(${k})" d="${P[t]}" fill="${c}" stroke="${e}" stroke-width="1.600"/>`).join('');
  const puff = (x, y, r, i) => `<circle class="co-puff" style="--d:${-i * 1.7}s" cx="${x}" cy="${y}" r="${r}" fill="url(#co-s${i % 2})"/>`;
  const skin = 'fill="none" stroke-linecap="round" stroke-linejoin="round"';
  return scene('sc-coa', `<defs>${grad('co-bg', [[0, '#12060a'], [.5, '#5a0d18'], [1, '#1c070c']])}${glow('co-r', '#ff2b3a', .95)}${glow('co-s0', '#ff6470', .42)}${glow('co-s1', '#d9a3ab', .3)}${grad('co-sh', [[0, '#3d3d47'], [1, '#24242c']])}</defs>
    <rect width="${W}" height="${H}" fill="url(#co-bg)"/><ellipse cx="1100" cy="150" rx="230" ry="130" fill="url(#co-r)"/><ellipse cx="560" cy="180" rx="330" ry="120" fill="url(#co-r)" opacity=".6"/>
    ${[[880, 130, 70], [930, 190, 80], [1010, 90, 60], [1180, 80, 75], [1190, 170, 70], [850, 60, 60], [700, 150, 100], [560, 90, 90], [420, 170, 110], [260, 110, 90], [110, 170, 110]].map(([x, y, r], i) => puff(x, y, r, i)).join('')}
    <rect y="212" width="${W}" height="18" fill="#120a0c"/><path d="M0 212H${W}" stroke="#7a2a30" stroke-width="1.500"/>
    <g transform="translate(990 24) scale(.46)">
      <path d="M150 260V200Q152 160 190 160H290Q318 162 320 200V260Z" fill="#15131a"/>
      <path d="M212 165V236Q245 272 278 234V165Z" fill="#d99f80"/><path d="M212 188Q240 214 278 184V200Q244 232 212 206Z" fill="#b97a5c" opacity=".7"/>
      <path d="M48 342Q74 250 122 216Q165 203 206 190L245 268L284 190Q330 204 368 220Q414 252 448 326L398 366L372 326V420H132V324L90 370Z" fill="url(#co-sh)" stroke="#0e0d12" stroke-width="4" stroke-linejoin="round"/>
      <path d="M132 324Q134 290 142 268M372 326Q370 292 360 268" fill="none" stroke="#0e0d12" stroke-width="4" stroke-linecap="round"/>
      <path d="M205 184L182 214L220 282L246 260Z" fill="#4a4a56" stroke="#0e0d12" stroke-width="4" stroke-linejoin="round"/><path d="M285 184L306 214L272 282L246 260Z" fill="#4a4a56" stroke="#0e0d12" stroke-width="4" stroke-linejoin="round"/>
      <path d="M246 262V340" stroke="#0e0d12" stroke-width="3"/><circle cx="252" cy="292" r="4" fill="#0e0d12"/><circle cx="252" cy="322" r="4" fill="#0e0d12"/>
      <g class="co-head"><ellipse cx="186" cy="126" rx="10" ry="17" fill="#d99f80"/><ellipse cx="297" cy="124" rx="10" ry="17" fill="#d99f80"/>
        <path d="M189 92Q186 146 204 171Q222 195 243 195Q266 194 282 168Q297 142 294 92Q288 58 240 58Q193 60 189 92Z" fill="#efbd9f"/><path d="M294 92Q297 142 282 168Q266 194 243 195Q270 176 276 140Q280 110 272 74Z" fill="#d99f80" opacity=".55"/>
        <path d="M181 114Q170 74 186 58Q186 42 206 42Q214 27 234 32Q250 22 264 34Q284 32 290 50Q308 62 303 112L294 114Q295 90 283 76Q274 84 262 76Q250 86 238 77Q224 86 212 77Q204 82 199 78Q189 92 190 115Z" fill="#4a2c1c"/><path d="M200 60Q208 48 220 52M232 48Q244 40 254 48M266 52Q278 50 282 62" fill="none" stroke="#6f4630" stroke-width="4" stroke-linecap="round"/>
        <g fill="#fff"><path d="M200 126Q212 116 226 126Q212 133 200 126Z"/><path d="M250 124Q264 114 278 124Q264 131 250 124Z"/></g><g class="co-eyes" fill="#3b2a22"><circle cx="213" cy="125" r="4.600"/><circle cx="264" cy="123" r="4.600"/></g>
        <path d="M199 125Q212 114 227 125M249 123Q264 112 279 123" fill="none" stroke="#7a4a35" stroke-width="3" stroke-linecap="round"/>
        <g fill="#fff" fill-opacity=".1" stroke="#17151b" stroke-width="5"><rect x="191" y="110" width="42" height="28" rx="8"/><rect x="244" y="108" width="43" height="28" rx="8"/></g><path d="M233 119Q238 115 244 118M191 118L182 114M287 116L299 112" fill="none" stroke="#17151b" stroke-width="5" stroke-linecap="round"/><path d="M199 131L209 115M253 129L263 113" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>
        <path d="M197 103Q211 96 229 102" fill="none" stroke="#4a2c1c" stroke-width="6" stroke-linecap="round"/><path class="co-brow" d="M249 99Q266 86 286 97" fill="none" stroke="#4a2c1c" stroke-width="6" stroke-linecap="round"/>
        <path d="M238 128Q230 147 233 151Q240 157 249 151" fill="none" stroke="#b97a5c" stroke-width="4" stroke-linecap="round"/><path d="M221 165Q232 159 241 162Q250 159 260 163" fill="none" stroke="#7a4f38" stroke-width="4.500" stroke-linecap="round" opacity=".55"/><path d="M222 173Q246 187 265 168M263 164Q268 167 268 171" fill="none" stroke="#9c4f42" stroke-width="4.500" stroke-linecap="round"/></g>
      <path d="M100 396H396L416 416H80Z" fill="#c98f55"/>${Array.from({ length: 8 }, (_, i) => `<path d="M${104 + i * 36.5} ${i % 2 ? 397 : 406}h36l${i < 4 ? -2 : 2} 9h-37Z" fill="#6b3218"/>`).join('')}
      ${set([['r', 122], ['b', 152], ['p', 182], ['p', 214], ['p', 292], ['q', 316], ['p', 340], ['r', 362]], 402, .95, '#f3e2bd', '#9c7a48')}
      <path d="M420 342L464 392L432 404" ${skin} stroke="#c98a6b" stroke-width="42"/><path d="M420 342L464 392L432 404" ${skin} stroke="#efbd9f" stroke-width="36"/><path d="M446 326L398 364L375 328V285L410 275Z" fill="#2e2e37"/><path d="M448 326L398 366L373 327" fill="none" stroke="#0e0d12" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><rect x="402" y="384" width="54" height="38" rx="17" fill="#efbd9f" stroke="#c98a6b" stroke-width="3"/><path d="M416 390V408M429 388V408M442 390V408" stroke="#c98a6b" stroke-width="3" stroke-linecap="round"/>
      <g class="co-arm"><path d="M76 350L42 388L176 342" ${skin} stroke="#c98a6b" stroke-width="42"/><path d="M76 350L42 388L176 342" ${skin} stroke="#efbd9f" stroke-width="36"/>
        ${set([['k', 264]], 414, 1.15, '#7d1f1a', '#2e0808')}<path d="M166 326Q196 308 232 320Q262 330 272 356Q274 370 266 370Q258 368 254 356Q250 372 240 370Q222 364 200 362L170 361" fill="#efbd9f" stroke="#c98a6b" stroke-width="3" stroke-linejoin="round"/><path d="M254 356Q248 342 234 338M240 368Q238 354 222 348" fill="none" stroke="#c98a6b" stroke-width="3" stroke-linecap="round"/></g>
      <path d="M50 338Q50 354 90 370L131 326V280L84 270Z" fill="#2e2e37"/><path d="M48 340Q50 356 90 370L132 325" fill="none" stroke="#0e0d12" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>
      ${set([['p', 128], ['b', 164], ['q', 196], ['q', 230], ['b', 300], ['p', 332], ['p', 364]], 416, 1.05, '#7d1f1a', '#2e0808')}
      <rect x="80" y="415" width="336" height="18" rx="3" fill="#dba765"/><path d="M80 420H416" stroke="#f3cf97" stroke-width="2"/><circle cx="150" cy="425" r="3" fill="#7a4a20"/><circle cx="346" cy="425" r="3" fill="#7a4a20"/>
    </g>`,
  'Play the Coach', sub);
}

// ---------------------------------------------------------------- the coach, version B: the knight explains a fork to three pawns
export function coachScene(sub) {
  const C = 24, X = 1058, Y = 62, at = (c, r) => [X + c * C + C / 2, Y + r * C + C / 2];
  const pc = (p, c, r) => img(p, X + c * C, Y + r * C, C);
  let sq = ''; for (let i = 0; i < 25; i++) sq += `<rect x="${X + (i % 5) * C}" y="${Y + Math.floor(i / 5) * C}" width="${C}" height="${C}" fill="${(i + Math.floor(i / 5) * 0) % 2 ? '#b5835a' : '#f0dcb4'}"/>`;
  const [ax, ay] = at(1, 3), [bx, by] = at(2, 1), ring = (c, r) => { const [x, y] = at(c, r); return `<circle class="cb-ring" cx="${x}" cy="${y}" r="13" fill="none" stroke="#ff5a4d" stroke-width="3"/>`; };
  const m = knightAt(944, 216, { size: 88, face: 'calm', flip: true, hop: false }).el;
  m.classList.add('cb-kn');
  m.querySelector('.hd').insertAdjacentHTML('beforeend', `<path d="M47 84Q70 104 98 84" fill="none" stroke="#e2483d" stroke-width="4"/><path d="M68 95V101" stroke="#e2483d" stroke-width="3"/><circle cx="70" cy="107" r="7.500" fill="#ffc93c" stroke="#7a3410" stroke-width="2.500"/><path d="M66 100H54V106H64Z" fill="#ffc93c" stroke="#7a3410" stroke-width="2.500" stroke-linejoin="round"/><circle cx="70" cy="107" r="2.500" fill="#7a3410"/>
    <path d="M34 32Q34 -4 62 -4Q84 -1 82 30Q58 16 34 32Z" fill="#e2483d" stroke="#7a1f18" stroke-width="3.500" stroke-linejoin="round"/><path d="M36 31Q20 28 8 38Q26 42 46 27Z" fill="#b5352e" stroke="#7a1f18" stroke-width="3.500" stroke-linejoin="round"/><circle cx="61" cy="-5" r="3.500" fill="#7a1f18"/><path d="M57 -3Q48 8 48 22" fill="none" stroke="#7a1f18" stroke-width="2" opacity=".6"/>`);
  const books = (x, k) => `<g transform="translate(${x} 0)"><path d="M0 128H${k * 13 + 14}" stroke="#7a4a2a" stroke-width="6" stroke-linecap="round"/>${Array.from({ length: k }, (_, i) => `<rect x="${7 + i * 13}" y="${125 - 26 - (i * 7) % 11}" width="11" height="${26 + (i * 7) % 11}" rx="1.500" fill="${['#e2483d', '#f2b632', '#4f8fd8', '#f1ede4', '#58b368'][i % 5]}"/>`).join('')}</g>`;
  return scene('sc-cob', `<defs>${grad('cb-w', [[0, '#0f3b3a'], [1, '#2b7a68']])}${glow('cb-g', '#ffe9b0', .5)}</defs>
    <rect width="${W}" height="206" fill="url(#cb-w)"/><circle cx="1110" cy="110" r="150" fill="url(#cb-g)"/><rect y="204" width="${W}" height="26" fill="#6e4326"/><rect y="204" width="${W}" height="3" fill="#a56b3e"/>
    ${books(700, 6)}${books(560, 5)}${books(380, 8)}${books(120, 7)}${img('bK', 660, 88, 40)}${img('wR', 300, 88, 40)}
    <path d="M1080 180L1064 222M1156 180L1172 222" stroke="#5a3620" stroke-width="6" stroke-linecap="round"/><rect x="${X - 7}" y="${Y - 7}" width="${5 * C + 14}" height="${5 * C + 14}" rx="6" fill="#5a3620"/>${sq}
    ${pc('bR', 0, 0)}${pc('bK', 4, 0)}${pc('bP', 3, 1)}${pc('bP', 0, 1)}${pc('wK', 3, 4)}<path class="cb-arrow" pathLength="1" d="M${ax} ${ay}L${bx - 3} ${by + 7}" stroke="#ffb52e" stroke-width="5" stroke-linecap="round" fill="none"/>
    <g class="cb-move" style="--x:${C}px;--y:${-2 * C}px">${pc('wN', 1, 3)}</g>${ring(0, 0)}${ring(4, 0)}`,
  'Play the Coach', sub, m,
  front(`<g class="cb-stick" style="transform-origin:984px 163px"><path d="M976 164L1096 145" stroke="#3a2212" stroke-width="5" stroke-linecap="round"/><path d="M976 164L1096 145" stroke="#e0b077" stroke-width="2.500" stroke-linecap="round"/><circle cx="1097" cy="145" r="4" fill="#e2483d"/></g>
    ${[[1050, 0], [1098, .5], [1146, 1.1]].map(([x, d]) => `<g class="cb-pawn" style="--d:${-d}s">${img('wP', x - 22, 188, 46)}</g>`).join('')}`));
}

// ---------------------------------------------------------------- small pictures
/** A square picture of a position: only the part of the board where the pieces stand, at least 5 squares wide. */
export function thumb(fen, label = '', flip = false) {
  const sq = [...parsePlacement(fen)].map(([s]) => [s.charCodeAt(0) - 97, Number(s[1]) - 1]);
  const lo = k => Math.min(...sq.map(p => p[k])), hi = k => Math.max(...sq.map(p => p[k]));
  const n = Math.min(8, Math.max(5, hi(0) - lo(0) + 1, hi(1) - lo(1) + 1));
  const from = k => Math.max(0, Math.min(8 - n, Math.round((lo(k) + hi(k) + 1 - n) / 2)));
  return picture({ fen, at: 'abcdefgh'[from(0)] + (from(1) + 1), n, flip }, label);
}

const board4 = () => { let s = ''; for (let r = 0; r < 4; r++) for (let f = 0; f < 4; f++) s += `<rect class="${(r + f) % 2 ? 'd' : 'l'}" x="${f * 25}" y="${r * 25}" width="25.300" height="25.300"/>`; return s; };
const DRILL = {
  colour: () => `<rect class="l" width="100" height="100"/><path class="d" d="M100 0V100H0Z"/><circle cx="50" cy="50" r="27" fill="#2a2620"/><text x="50" y="60" text-anchor="middle" font-size="29" font-weight="800" fill="#fff">e4</text>`,
  find: () => `${board4()}<g fill="none" stroke="#d8402f"><circle cx="62.500" cy="37.500" r="21" stroke-width="5"/><path d="M62.500 7V24M62.500 51V68M32 37.500H49M76 37.500H93" stroke-width="5" stroke-linecap="round"/></g><circle cx="62.500" cy="37.500" r="4.500" fill="#d8402f"/>`,
  knight: () => `${board4()}<rect x="50" y="0" width="25" height="25" fill="#4f9d4a" opacity=".55"/><path d="M37.500 50V14H57" fill="none" stroke="#4f9d4a" stroke-width="6" stroke-linejoin="round"/><path d="M55 4L70 14L55 24Z" fill="#4f9d4a"/>${img('wN', 19, 48, 38)}`,
  lines: () => `${board4()}<g stroke="#ef9a1a" stroke-width="5" stroke-linecap="round" opacity=".9"><path d="M37 62L92 7M37 62V6M37 62H94M37 62L6 31M37 62L68 94"/></g>${img('wQ', 17, 42, 42)}`,
  // blunder check
  safe: () => `<rect class="l" width="100" height="100"/><path class="d" d="M100 0V100H0Z"/>${img('wB', 23, 4, 54)}<g fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><circle cx="27" cy="74" r="17" fill="#3b8f4b" stroke="none"/><path d="M19 75l6 6l11 -13"/><circle cx="73" cy="74" r="17" fill="#d8402f" stroke="none"/><path d="M66 67l14 14M80 67l-14 14"/></g>`,
  loose: () => `${board4()}<rect x="50" y="25" width="25" height="25" fill="#d8402f" opacity=".6"/>${img('bN', 41, 16, 43)}<circle cx="62.500" cy="37.500" r="27" fill="none" stroke="#d8402f" stroke-width="5" stroke-dasharray="9 6" stroke-linecap="round"/>${img('bP', 2, 52, 22)}${img('bP', 77, 77, 22)}`,
  count: () => `${board4()}<g stroke="#ef9a1a" stroke-width="6" stroke-linecap="round"><path d="M38 62V16M38 62H84M38 62L74 26"/></g><g fill="#ef9a1a"><path d="M28 18L38 3L48 18Z"/><path d="M82 52L97 62L82 72Z"/><path d="M66 20L83 17L80 34Z"/></g>${img('wQ', 16, 42, 42)}<circle cx="81" cy="83" r="14" fill="#2a2620"/><text x="81" y="90" text-anchor="middle" font-size="19" font-weight="800" fill="#fff">3</text>`,
  routine: () => `${board4()}<rect width="100" height="100" fill="#2a2620" opacity=".55"/><path d="M50 13C31 13 21 27 24 42C26 53 36 56 37 68H63C64 56 74 53 76 42C79 27 69 13 50 13Z" fill="#ffd35c"/><path d="M39 75H61M42 84H58" stroke="#f6efe5" stroke-width="6" stroke-linecap="round"/>${img('wN', 32, 20, 36)}`,
};
/** The coloured band on top of a card on the puzzles page. */
const watch = (n, part) => { const a = part * 2 * Math.PI; return `<rect x="75" y="3" width="10" height="8" rx="2" fill="#fff"/><path d="M104 16l6 6" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="80" cy="37" r="26" fill="#fff"/><circle cx="80" cy="37" r="21" fill="#2a1a3c" opacity=".12"/><path d="M80 37V16A21 21 0 ${part > .5 ? 1 : 0} 1 ${f1(80 + 21 * Math.sin(a))} ${f1(37 - 21 * Math.cos(a))}Z" fill="#ff9d3c"/><text x="80" y="46" text-anchor="middle" font-size="25" font-weight="900" fill="#2a1a3c">${n}</text>`; };
const MODE = {
  redo: ['#2f8f86', '#1c5a62', () => `<path d="M57 45A26 26 0 1 1 72 60" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M46 39L58 54L68 38Z" fill="#fff"/>${img('wP', 61, 15, 40)}`],
  timed3: ['#4a78d8', '#2a4796', () => watch(3, .6)],
  timed5: ['#8a56cf', '#51308f', () => watch(5, 1)],
  streak: ['#e2622a', '#96301c', () => [[44, .8, .55], [116, .8, .55], [80, 1.25, 1]].map(([x, k, o]) => `<g transform="translate(${x} ${58 - 22 * k}) scale(${.56 * k})" opacity="${o}"><path d="M1 -78C5 -56 -8 -46 -19 -33C-29 -21 -33 -12 -33 -1C-33 14 -19 22 0 22S33 14 33 -2C33 -18 25 -30 20 -40C17 -32 14 -28 9 -26C12 -44 9 -64 1 -78Z" transform="translate(0 28) scale(.9)" fill="#ffd35c"/></g>`).join('')],
};
export const modePic = id => h('span', { class: 'mode-pic', style: { '--a': MODE[id][0], '--b': MODE[id][1] }, 'aria-hidden': 'true', html: `<svg viewBox="0 0 160 70">${MODE[id][2]()}</svg>` });
export const drillPic = id => h('span', { class: 'drill-pic', 'aria-hidden': 'true', html: `<svg viewBox="0 0 100 100" class="pic">${DRILL[id]()}</svg>` });

const MEDAL = { 3: 'P', 7: 'N', 14: 'B', 30: 'R', 50: 'Q', 100: 'K' }, METAL = { 3: ['#e09a66', '#8d4a22'], 7: ['#e6eaf0', '#8791a1'], 14: ['#ffdf86', '#b9811d'], 30: ['#8fe0c6', '#24786a'], 50: ['#a9c8ff', '#3d5fae'], 100: ['#f3a7b9', '#9b2f4d'], 200: ['#d5b4ff', '#6a3fb0'], 365: ['#ffb46b', '#d2401a'] };
/** A medal for a streak of g days with a piece on it. part: how much of the way is done, 0 to 1. */
export function medal(g, part) {
  const [a, b] = METAL[g], on = part >= 1, C = 2 * Math.PI * 44;
  const face = MEDAL[g] ? img('w' + MEDAL[g], 27, 26, 46) : `<text x="50" y="${59}" text-anchor="middle" font-size="26" font-weight="800" fill="#fff">${g}</text>`;
  return h('span', { class: 'medal' + (on ? ' on' : ''), 'aria-hidden': 'true', html: `<svg viewBox="0 0 100 100"><defs><linearGradient id="md${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
    <circle class="ring" cx="50" cy="50" r="44"/>${on ? '' : `<circle class="got" cx="50" cy="50" r="44" stroke="${a}" stroke-dasharray="${f1(C * part)} ${f1(C)}" transform="rotate(-90 50 50)"/>`}
    <g class="coin"><circle cx="50" cy="50" r="${on ? 46 : 36}" fill="url(#md${g})"/><circle cx="50" cy="50" r="${on ? 38 : 30}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2"/>${face}</g></svg>` });
}

const RATE = {
  rapid: ['#58b368', '<circle cx="12" cy="13.500" r="7.500"/><path d="M12 9.500V13.500L14.800 15.300M9.500 2.800H14.500M12 3V6"/>'],
  blitz: ['#f0b429', '<path d="M13.500 2.500L5 13.500H11L10 21.500L19 10H12.800Z" fill="currentColor"/>'],
  bullet: ['#ef7a3a', '<path d="M3 8.500H12.500C17 8.500 20 10.500 21.500 12C20 13.500 17 15.500 12.500 15.500H3ZM7 8.500V15.500"/>'],
  daily: ['#6aa7e8', '<circle cx="12" cy="12" r="4.200" fill="currentColor"/><path d="M12 2.500V4.500M12 19.500V21.500M2.500 12H4.500M19.500 12H21.500M5.300 5.300L6.700 6.700M17.300 17.300L18.700 18.700M18.700 5.300L17.300 6.700M6.700 17.300L5.300 18.700"/>'],
  puzzle: ['#b58af0', '<path d="M4 8H8.500C7.500 5.500 9 3.500 11 3.500S14.500 5.500 13.500 8H18V12.500C20.500 11.500 22 13 22 15S20.500 18.500 18 17.500V21H4Z"/>'],
};
RATE.classical = RATE.daily;
// the five skills of the calculation gym
Object.assign(RATE, {
  acc: ['#ef6a5a', '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.500"/><circle cx="12" cy="12" r="1" fill="currentColor"/>'],
  vis: ['#4fc3c0', '<path d="M2.500 12Q7 5.500 12 5.500T21.500 12Q17 18.500 12 18.500T2.500 12Z"/><circle cx="12" cy="12" r="3" fill="currentColor"/>'],
  opp: ['#6aa7e8', '<path d="M12 3L19.500 5.500V11.500C19.500 16.500 16.500 19.500 12 21.500C7.500 19.500 4.500 16.500 4.500 11.500V5.500Z"/>'],
  eff: ['#58b368', '<path d="M4 17A8.500 8.500 0 1 1 20 17M12 15L16 9"/><circle cx="12" cy="15" r="1.500" fill="currentColor"/>'],
  speed: RATE.blitz,
});
/** The coloured sign of a time control or a skill. */
export const rateIcon = k => h('span', { class: 'rate-ic', style: { '--c': RATE[k][0] }, 'aria-hidden': 'true', html: `<svg viewBox="0 0 24 24">${RATE[k][1]}</svg>` });
