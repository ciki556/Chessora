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
};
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
/** The coloured sign of a time control. */
export const rateIcon = k => h('span', { class: 'rate-ic', style: { '--c': RATE[k][0] }, 'aria-hidden': 'true', html: `<svg viewBox="0 0 24 24">${RATE[k][1]}</svg>` });
