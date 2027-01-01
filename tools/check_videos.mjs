// Checks data/videos.json: node tools/check_videos.mjs            (rules only, no internet)
//                          node tools/check_videos.mjs --online   (also asks YouTube and Commons whether each video is still there with the same licence)
// The app is free today but may be paid one day, so every video must be usable in a paid app:
// no NonCommercial, no NoDerivatives, no "all rights reserved", and a written licence review for each one.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const json = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url)));
const { videos, chapters } = json('videos.json');
const more = Object.keys(json('more_openings.json').openings);   // openings without a chapter go by their own id
const known = new Set([...json('book.json').parts.flatMap(p => p.chapters.map(c => c.id)), ...more]);
const PAID_OK = /^(CC0 1\.0|Public domain|CC BY (2\.0|2\.5|3\.0|4\.0)( [A-Z]{2})?|CC BY-SA (2\.0|2\.5|3\.0|4\.0)( [A-Z]{2})?)$/;

const used = new Set();
for (const [ch, ids] of Object.entries(chapters)) {
  assert.ok(known.has(ch), `no such chapter or opening: ${ch}`);
  assert.equal(new Set(ids).size, ids.length, `${ch}: a video twice`);
  for (const id of ids) { assert.ok(videos[id], `${ch}: no video ${id}`); used.add(id); }
}
for (const [id, v] of Object.entries(videos)) {
  const at = `${id}: `;
  assert.ok(used.has(id), at + 'not shown anywhere');
  for (const k of ['title', 'who', 'about', 'credit', 'page', 'license', 'licenseUrl', 'ref']) assert.ok(v[k], at + 'missing ' + k);
  assert.ok(Number.isInteger(v.seconds) && v.seconds > 0, at + 'seconds');
  assert.match(v.license, PAID_OK, at + `the licence "${v.license}" does not allow use in a paid app`);
  if (v.host === 'youtube') { assert.match(v.ref, /^[\w-]{11}$/, at + 'YouTube id'); assert.ok(v.page.includes(v.ref), at + 'page is another video'); }
  else { assert.equal(v.host, 'commons', at + 'host'); assert.match(v.ref, /^https:\/\/upload\.wikimedia\.org\/.+\.(webm|ogv|mp4)$/, at + 'file address'); }
  assert.equal(typeof v.human, 'boolean', at + 'human');
  const r = v.review;
  assert.ok(r && r.paid === true && r.evidence && /^\d{4}-\d\d-\d\d$/.test(r.on), at + 'no licence review that clears it for a paid app');
}
console.log(`${Object.keys(videos).length} videos in ${Object.keys(chapters).length} chapters and openings, all cleared for a paid app`);

if (process.argv.includes('--online')) {
  let bad = 0;
  const say = (id, t) => { bad++; console.log(`  ${id}: ${t}`); };
  const list = Object.entries(videos);
  const look = async ([id, v]) => {
    try {
      if (v.host === 'youtube') {
        // the licence row of the page itself; the player's data needs a sign-in on some networks, so embedding is asked from oEmbed
        const html = await (await fetch(`https://www.youtube.com/watch?v=${v.ref}&hl=en`, { headers: { 'Accept-Language': 'en' } })).text();
        const rows = html.match(/"metadataRowRenderer":\{.{0,600}/g) || [];
        const embed = (await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(v.page))).status;
        if (embed === 401 || embed === 403) say(id, 'may no longer be shown on other sites'); else if (embed !== 200) say(id, `is gone or private (${embed})`);
        else if (!html.includes('ytInitialData')) say(id, 'YouTube did not show the page, try again');
        else if (!rows.some(r => r.includes('Creative Commons Attribution'))) say(id, 'the Creative Commons licence is no longer on the page');
      } else {
        const file = decodeURIComponent(v.page.split('/wiki/')[1]);
        const q = new URLSearchParams({ action: 'query', format: 'json', prop: 'imageinfo', iiprop: 'extmetadata|url', titles: file });
        const page = Object.values((await (await fetch('https://commons.wikimedia.org/w/api.php?' + q)).json()).query.pages)[0];
        const now = page.imageinfo?.[0]?.extmetadata?.LicenseShortName?.value;
        if (!now) say(id, 'the file is gone'); else if (now.toLowerCase() !== v.license.toLowerCase()) say(id, `the licence is now ${now}`);
      }
    } catch (e) { say(id, 'could not be checked: ' + e.message); }
  };
  for (let i = 0; i < list.length; i += 2) { await Promise.all(list.slice(i, i + 2).map(look)); await new Promise(r => setTimeout(r, 400)); }   // slowly: YouTube turns a fast reader away
  console.log(bad ? `${bad} to look at` : 'all still online under the same licence');
  process.exitCode = bad ? 1 : 0;
}
