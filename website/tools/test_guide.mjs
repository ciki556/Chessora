// The knight who shows visitors around: scrolling must never darken, move or zoom the page; clicking must; scrolling ends it.
//   node website/tools/test_guide.mjs [http://localhost:1300/website/]      (needs Playwright and the local site)
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const url = process.argv[2] || 'http://localhost:1300/website/';
const browser = await chromium.launch();
let bad = 0;
const ok = (what, yes, extra = '') => { console.log(yes ? 'ok  ' : 'FAIL', what, extra); if (!yes) bad++; };
async function open(o = {}) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, ...o });
  page.on('pageerror', e => ok('no script errors', false, e.message));
  await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
  await page.goto(url);
  const says = async (t, ms = 9000) => page.waitForFunction(x => document.querySelector('.g-bubble.in .sr')?.textContent.includes(x), t, { timeout: ms }).then(() => true, () => false);
  const led = () => page.evaluate(() => document.body.classList.contains('led'));
  const go = id => page.evaluate(i => { const r = document.getElementById(i).getBoundingClientRect(); scrollTo({ top: r.top + scrollY - 80, behavior: 'instant' }); }, id);
  const y = () => page.evaluate(() => scrollY);
  return { page, says, led, go, y };
}
async function scrolling() {
  const { page, says, led, go, y } = await open();
  ok('says hello', await says('I am your knight'));
  for (const [id, line] of [['daily', 'Five small jobs'], ['lost', 'still hurts'], ['mistakes', 'blunder coming back']]) {   // out of order
    await go(id); const at = await y();
    ok('follows to ' + id, await says(line));
    ok('  and leaves the page alone', !(await led()) && await y() === at && !await page.$('.g-lit'));
  }
  await page.close();
}
async function clicking() {
  const { page, says, led, y } = await open();
  await says('I am your knight'); await page.waitForTimeout(500);
  await page.click('.g-btn:not(.plain)');
  ok('leads after a click', await says('still hurts') && await led() && !!await page.waitForSelector('.g-lit'));
  await page.waitForTimeout(500); await page.click('.g-btn:not(.plain)');
  ok('Next goes on', await says('mates in two') && await led());
  await page.mouse.wheel(0, 40); await page.waitForTimeout(400);
  ok('scrolling ends it', !(await led()) && !await page.$('.g-lit'));
  await page.click('.g-btn:not(.plain)'); await page.waitForTimeout(250); await page.mouse.wheel(0, 100); await page.waitForTimeout(300);
  const at = await y(); await page.waitForTimeout(700);
  ok('scrolling interrupts him on the way', !(await led()) && await y() === at);
  await page.close();
}
async function leaving() {
  const { page, says } = await open();
  await says('I am your knight'); await page.waitForTimeout(500);
  await page.click('.g-x'); await page.waitForTimeout(900);
  ok('can be sent away', !await page.isVisible('.tk'));
  await page.reload(); await page.waitForTimeout(2200);
  ok('stays away', !await page.isVisible('.tk'));
  await page.click('#callKnight');
  ok('can be called back', await says('That is everything'));
  await page.close();
}
async function calm() {
  const { page, says, led } = await open({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 } });
  ok('works without motion', await says('I am your knight'));
  await page.click('.g-btn:not(.plain)');
  ok('leads without motion', await says('still hurts') && await led());
  ok('no sideways scrolling', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.close();
}
/** On a phone: swiping in the middle of a movement must not make him jump about, and nothing of him is cut off. */
async function phone() {
  const { page, says, go } = await open({ viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true });
  await says('I am your knight'); await page.waitForTimeout(400);
  await page.evaluate(() => {   // every frame: where he is and how far he is turned
    window.seen = []; const tk = document.querySelector('.tk'), spin = tk.querySelector('.tk-spin');
    (function f() { const m = new DOMMatrix(tk.style.transform); seen.push({ x: m.e, y: m.f, r: Math.abs(parseFloat(spin.style.transform.split('rotate(')[1])) % 360, top: scrollY }); requestAnimationFrame(f); })();
  });
  await page.evaluate(() => { dispatchEvent(new Event('chessora-screen')); setTimeout(() => scrollTo({ top: scrollY + document.querySelector('#lostForm').getBoundingClientRect().top - 330, behavior: 'instant' }), 40); });
  ok('phone: follows after an interrupted hop', await says('still hurts'));
  const seen = await page.evaluate(() => seen.splice(0)); const end = seen.at(-1);
  ok('phone:   and is not there before he lands', !seen.some(s => Math.hypot(s.x - end.x, s.y - end.y) < 2 && Math.min(s.r, 360 - s.r) > 40));
  await go('try'); await page.waitForTimeout(520); await go('mistakes');
  await says('blunder coming back');
  const inside = () => page.evaluate(() => { const r = document.querySelector('.tk .mascot').getBoundingClientRect(), e = 2; return r.left > -e && r.right < innerWidth + e; });
  ok('phone: all of him on the screen', await inside());
  await go('returns'); await says('Right first time'); ok('phone:   at the last day too', await inside());
  const apart = () => page.evaluate(() => { const c = document.querySelector('.guide-fx').getBoundingClientRect().top, k = document.querySelector('.tk').getBoundingClientRect().top; return c - k; });
  await page.waitForTimeout(1200); const a = await apart(), b = await page.evaluate(() => { scrollBy({ top: 60, behavior: 'instant' }); const c = document.querySelector('.guide-fx').getBoundingClientRect().top, k = document.querySelector('.tk').getBoundingClientRect().top; return c - k; });
  ok('phone: his shadow scrolls with him', Math.abs(a - b) < 1);
  ok('phone: no sideways scrolling', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.close();
}
await Promise.all([scrolling(), clicking(), leaving(), calm(), phone()]);
await browser.close();
console.log(bad ? `${bad} failed` : 'all passed');
process.exit(bad ? 1 : 0);
