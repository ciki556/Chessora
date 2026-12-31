// Takes the app screens the website shows: the real app, light theme, burnt orange, with a made-up player.
//   node website/tools/capture.mjs [name ...]      (needs playwright)
// Every picture is a whole iPhone display (390 x 844 points, 3x) with a drawn status bar on top.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');

const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '../..'), PORT = 1400 + Math.floor(Math.random() * 500), BAR = 52;
const only = process.argv.slice(2);
const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const ago = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return key(d); };

// the sample player: twelve days in a row, half of today's session done
const book = JSON.parse(readFileSync(join(root, 'data/book.json')));
const chapters = book.parts.flatMap(p => p.chapters.map(c => c.id));
const eg = JSON.parse(readFileSync(join(root, 'data/endgames.json'))).groups.flatMap(g => g.items.map(i => i.id));
const days = { [ago(0)]: { vision: 2, safety: 1 } };
for (let i = 1; i < 12; i++) days[ago(i)] = { puzzle: 6, vision: 1 };
for (const i of [14, 15, 16, 18, 19, 20, 21, 22, 25, 26]) days[ago(i)] = { puzzle: 4 };
// mistakes: positions out of data/coach.json with the opponents' names and links taken out
const coach = JSON.parse(readFileSync(join(root, 'data/coach.json')));
const puzzles = coach.puzzles.slice(-60).map((p, i) => ({ ...p, t: i, game: { ...p.game, opp: 'opponent', url: '#' } }));
const USER = 'sample_player';
const acct = { id: '00000000-0000-4000-8000-000000000000', email: 'sample@example.com' };   // made up: the app only opens with an account
const session = { access_token: 'x', refresh_token: 'x', token_type: 'bearer', expires_in: 1e6, expires_at: Math.floor(Date.now() / 1000) + 1e6, user: acct };
const state = {
  acct: { user: acct },
  days, linked: { chesscom: USER }, rating: { rapid: 1084 }, pz: { rating: 1142, n: 186 },
  'book': { read: Object.fromEntries(chapters.slice(0, 15).map(c => [c, 1])), place: { start: chapters[0], ticked: true } },
  eg: Object.fromEntries(eg.slice(0, 9).map(i => [i, 2])),
  found: { [USER]: { done: ['1'], puzzles, ms: 1, n: 48 } }, my: { tab: 'train' },
};

const play = async (page, f, moves) => {        // drags the pieces on the board of the page
  for (const m of moves) {
    const b = await f.locator('.board').first().boundingBox(), q = b.width / 8;
    const at = s => [b.x + (s.charCodeAt(0) - 96.5) * q, b.y + (8.5 - Number(s[1])) * q];
    await page.mouse.click(...at(m.slice(0, 2))); await page.mouse.click(...at(m.slice(2)));
    await page.waitForTimeout(1900);
  }
};
const SCREENS = {
  home: { hash: '#/' },
  puzzle: { hash: '#/puzzles/mate2' },
  solve: { hash: '#/mistakes/train', act: (page, f) => f.locator('button:visible', { hasText: 'olution' }).first().click({ timeout: 4000 }) },
  endgame: { hash: '#/endgames/re-lucena', act: (page, f) => f.evaluate(() => document.querySelector('.board').scrollIntoView({ block: 'center' })) },
  opening: { hash: '#/train/italian-piano/w', act: async (page, f) => { await f.locator('.ls-foot .btn').click(); await page.waitForTimeout(700); await play(page, f, ['e2e4', 'g1f3', 'f1c4', 'c2c3']); } },
  chapter: { hash: '#/book/pawn-endings' },
  streak: { hash: '#/streak' },
  lesson: { hash: '#/learn/piece-activity', act: async (page, f) => { await f.locator('button', { hasText: 'No, I will read' }).click(); await page.waitForTimeout(2500); } },
};

const frame = `<!doctype html><style>*{margin:0;box-sizing:border-box}body{width:390px;height:844px;overflow:hidden;background:#f5f1e8;font:600 16px "Inter Tight"}
@font-face{font-family:"Inter Tight";src:url(/css/fonts/inter-tight.woff2);font-weight:100 900}
.b{height:${BAR}px;display:flex;justify-content:space-between;align-items:center;padding:8px 30px 0 46px;color:#2a2621}iframe{border:0;width:390px;height:${844 - BAR}px;display:block}svg{height:13px;margin-left:5px;vertical-align:-1px}</style>
<div class=b><span>9:41</span><span><svg viewBox="0 0 19 13" fill="#2a2621"><rect y="8" width="3.4" height="5" rx="1"/><rect x="5" y="5.4" width="3.4" height="7.6" rx="1"/><rect x="10" y="2.8" width="3.4" height="10.2" rx="1"/><rect x="15" width="3.4" height="13" rx="1"/></svg><svg viewBox="0 0 28 13"><rect x=".5" y=".5" width="23.5" height="12" rx="3.6" fill="none" stroke="#2a2621" opacity=".45"/><rect x="2" y="2" width="20.5" height="9" rx="2.3" fill="#2a2621"/><path d="M25.4 4.4v4.2c.8-.3 1.4-1.1 1.4-2.1s-.6-1.8-1.4-2.1Z" fill="#2a2621" opacity=".5"/></svg></span></div><iframe id=f></iframe>`;

const server = spawn('node', [join(root, 'serve.mjs'), String(PORT)], { cwd: root, stdio: 'ignore', env: { ...process.env, BROWSER: 'none' } });
await new Promise(r => setTimeout(r, 900));
const browser = await chromium.launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, reducedMotion: 'reduce' });
  await ctx.route('**/*', r => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  await ctx.route('**/__frame', r => r.fulfill({ contentType: 'text/html', body: frame }));
  await ctx.addInitScript(([s, a]) => { localStorage.setItem('p1300.auth', a); localStorage.setItem('p1300.theme', 'light'); localStorage.setItem('p1300.accent', 'orange'); localStorage.setItem('project1300.v1', s); }, [JSON.stringify(state), JSON.stringify(session)]);
  for (const [name, s] of Object.entries(SCREENS)) {
    if (only.length && !only.includes(name)) continue;
    const page = await ctx.newPage();
    page.on('pageerror', e => console.log(name, 'error:', e.message));
    await page.goto(`http://localhost:${PORT}/__frame`);
    await page.evaluate(h => { document.getElementById('f').src = '/index.html' + h; }, s.hash);
    await page.waitForTimeout(3500);
    if (s.act) { await s.act(page, page.frames()[1]); await page.waitForTimeout(1500); }
    const png = await page.screenshot();
    const webp = await page.evaluate(async b64 => {
      const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
      const c = document.createElement('canvas'); c.width = 900; c.height = Math.round(900 * img.height / img.width);
      const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/webp', 0.88).split(',')[1];
    }, png.toString('base64'));
    writeFileSync(join(here, `../assets/screens/${name}.webp`), Buffer.from(webp, 'base64'));
    console.log(name, Math.round(webp.length * 0.75 / 1024) + ' KB');
    await page.close();
  }
} finally { await browser.close(); server.kill(); }
