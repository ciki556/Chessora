// Optional videos for chapters, live lessons and openings. Data: data/videos.json, checked by tools/check_videos.mjs.
// Nothing is loaded from YouTube or Wikimedia Commons before the reader presses play.
import { h, loadJSON, modal, plural } from './util.js';

export const loadVideos = () => loadJSON('data/videos.json').catch(() => ({ videos: {}, chapters: {} }));   // videos are an extra: no page waits for them in vain

/** The videos of a chapter, in the order they are shown. */
export const videosOf = (data, chapter) => (data.chapters[chapter] || []).map(id => data.videos[id]);

const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function player(v) {
  if (v.host === 'youtube') {
    const q = new URLSearchParams({ autoplay: 1, rel: 0, playsinline: 1, ...(v.from ? { start: v.from } : {}) });
    return h('iframe', { src: `https://www.youtube-nocookie.com/embed/${v.ref}?${q}`, title: v.title, allow: 'autoplay; encrypted-media; fullscreen; picture-in-picture', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin' });
  }
  return h('video', { src: v.ref + (v.from ? '#t=' + v.from : ''), controls: true, autoplay: true, playsinline: true, 'aria-label': v.title });
}

/** One video: a cover with a play button, then who explains, what it is about and the licence. */
export function videoCard(v) {
  const frame = h('div', { class: 'vid-frame' });
  const play = h('button', { type: 'button', class: 'vid-play', 'aria-label': `Play the video: ${v.title}`, onclick: () => { frame.replaceChildren(player(v)); frame.firstChild.focus(); } },
    h('img', { src: `img/pieces/${v.icon || 'wN'}.svg`, alt: '' }), h('i', { 'aria-hidden': 'true' }), h('span', null, clock(v.seconds)));
  frame.append(play);
  const link = (url, text) => h('a', { href: url, target: '_blank', rel: 'noopener' }, text);
  return h('div', { class: 'vid' }, frame, h('div', { class: 'vid-text' },
    h('b', null, v.title), h('span', { class: 'vid-who' }, v.who), v.about ? h('p', null, v.about) : null,
    h('small', null, link(v.page, v.credit), ' · ', link(v.licenseUrl, v.license), v.host === 'youtube' ? ' · plays from YouTube' : ' · plays from Wikimedia Commons')));
}

/** A fold at the top of the chapter; hidden when it has no video. */
export function videoBox(chapter) {
  const box = h('details', { class: 'vids vid-fold', hidden: true });
  loadVideos().then(data => {
    const list = videosOf(data, chapter);
    if (!list.length) return;
    box.append(h('summary', null, h('i', { 'aria-hidden': 'true' }), h('b', null, 'Watch it explained'), h('span', null, `${plural(list.length, 'video')}, optional`)), ...list.map(videoCard));
    box.hidden = false;
  });
  return box;
}

/** A button that opens the chapter's videos over the page; hidden when it has none. */
export function videoButton(chapter, title, cls = 'btn sec') {
  const b = h('button', { type: 'button', class: cls, hidden: true }, 'Watch a video');
  loadVideos().then(data => {
    const list = videosOf(data, chapter);
    if (!list.length) return;
    b.hidden = false;
    b.onclick = () => {
      const shut = () => { m.close(); b.focus(); };
      const onKey = e => { if (e.key === 'Escape') shut(); };
      const off = () => { document.removeEventListener('keydown', onKey); window.removeEventListener('hashchange', shut); };
      const m = modal(h('div', { class: 'vids' }, h('h2', null, title), ...list.map(videoCard), h('button', { type: 'button', class: 'btn sec', onclick: () => shut() }, 'Close')), { onClose: off });
      m.box.classList.add('vid-modal'); m.box.setAttribute('role', 'dialog'); m.box.setAttribute('aria-modal', 'true'); m.box.setAttribute('aria-label', 'Videos: ' + title);
      document.addEventListener('keydown', onKey); window.addEventListener('hashchange', shut);
      m.box.querySelector('.vid-play').focus();
    };
  });
  return b;
}
