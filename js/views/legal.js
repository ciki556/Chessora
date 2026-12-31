// About, privacy policy, terms of use, and licences and credits: #/about  #/privacy  #/terms  #/licences
// Keep these true: when the site stores or sends something new, change the privacy page and UPDATED with it.
import { h } from '../util.js';
import { OPERATOR } from '../config.js';

const UPDATED = '31 December 2026';
export const LEGAL = [['about', 'About'], ['privacy', 'Privacy'], ['terms', 'Terms'], ['licences', 'Licences']];

const a = (href, text) => h('a', /^http/.test(href) ? { href, target: '_blank', rel: 'noopener' } : { href }, text);
const p = (...x) => h('p', null, ...x);
const h2 = t => h('h2', null, t);
const ul = (...items) => h('ul', null, items.map(i => h('li', null, i)));
const b = t => h('b', null, t);
export const mail = () => (OPERATOR.email ? h('a', { href: 'mailto:' + OPERATOR.email }, OPERATOR.email) : h('span', { class: 'pill r' }, 'contact address to be added'));
const who = () => (OPERATOR.name ? [OPERATOR.name, OPERATOR.country].filter(Boolean).join(', ') : h('span', { class: 'pill r' }, 'name to be added'));
const NOT_AFFILIATED = 'Chessora is an independent site. It is not affiliated with, endorsed by or sponsored by Chess.com or Lichess. Chess.com is a trademark of Chess.com, LLC.';

const PAGES = {
  about: () => [h('h1', null, 'About Chessora'),
    p('Chessora is a free site for studying chess. It is aimed at players working towards a rating of about 1300. There are no ads and nothing to buy.'),
    h2('Who runs it'), p('Operator: ', who()), p('Contact: ', mail()),
    p('Write to this address about anything: a mistake in the book, a question about your data, a copyright concern, or a problem with your account.'),
    h2('Not affiliated'), p(NOT_AFFILIATED),
    h2('The rest'), p(a('#/privacy', 'Privacy policy'), ' · ', a('#/terms', 'Terms of use'), ' · ', a('#/licences', 'Licences and credits'), ' · ', a('#/sources', 'Sources of the book'))],

  privacy: () => [h('h1', null, 'Privacy policy'), h('p', { class: 'muted' }, 'Last changed: ' + UPDATED),
    p(b('In short: '), 'without an account, your progress stays in your browser. With an account, it is also stored on our database provider’s servers so you can use it on every device. We do not sell data, show ads or use tracking code. You can download or delete your data on the ', a('#/profile', 'Profile'), ' page.'),
    h2('Who is responsible'), p(who(), '. Contact: ', mail()),
    h2('Without an account'),
    p('Your progress, settings, linked usernames, notes and reviewed games are kept in your browser’s local storage. The site does not send them to us. It needs this storage to work and sets no advertising or tracking cookies.'),
    h2('With an account'), p('We store:'),
    ul('your email address, the name you choose, and a protected (hashed) form of your password;',
      'the chess.com and Lichess usernames you link, the code used to verify a chess.com account, and whether it was verified;',
      'statistics computed from the linked chess.com account, including the time and your rating for each rapid game of the last 12 months with games;',
      'your training progress: chapters read, exercises, ratings, streaks, settings, notes you write about your mistakes, and links to games you marked as reviewed;',
      'puzzles made from your games, which include the opponent’s username and rating, the date and a link to the game.'),
    p('Full game reviews stay in your browser. Our providers may also record technical data such as your IP address, browser and log-in times.'),
    h2('Other services your browser talks to'),
    ul(['chess.com, when you link an account or open your games: it receives the username. ', a('https://www.chess.com/legal/privacy', 'Their privacy policy')],
      ['Lichess, when you link a Lichess account (the username) and in the Endgame Trainer (the position on the board). ', a('https://lichess.org/privacy', 'Their privacy policy')]),
    p('Like every website you visit, they also see your IP address.'),
    h2('Why we use the data, and on what basis'),
    ul('To give you the account you asked for and keep your progress in it: this is needed for our agreement with you.',
      'To keep the site working and secure, and to make puzzles from games in which an opponent’s username appears: this is our legitimate interest. You can object to it.'),
    h2('Who processes it for us'),
    ul('Supabase: accounts and database.', 'Cloudflare: delivers the site.', 'An email provider: sends the confirmation and password emails.'),
    p('They may process data outside your country, including in the United States, under their data-processing terms. We share data with nobody else unless the law requires it.'),
    h2('How long we keep it'),
    p('Until you delete it or your account. Deleting the account removes your login, profile and progress from the database at once; copies in our providers’ backups and logs disappear when those expire. What is in your browser stays there until you clear it. Logging out, or deleting your account from another device, does not clear it. On a shared computer use “Clear this browser” on the Profile page.'),
    h2('Your rights'),
    p('You can ask for a copy of your data, have it corrected or deleted, take it elsewhere, restrict its use or object to it. Use the Profile page or write to ', mail(), '. You can also complain to the data-protection authority where you live. In Serbia that is the ', a('https://www.poverenik.rs/', 'Commissioner for Information of Public Importance and Personal Data Protection'), '.'),
    h2('If you played against someone who uses Chessora'),
    p('Your public chess.com username, your rating and the game may be in that person’s own puzzles. Only they can see them. Write to us if you want them removed.'),
    h2('Children'),
    p('Accounts are for people aged 15 or older. If you are younger, a parent or guardian has to agree and create the account for you. If you think a child has an account without that, write to us and we will delete it.'),
    h2('Changes'), p('When this policy changes, the date at the top changes too. We will tell account holders about important changes on the site or by email.')],

  terms: () => [h('h1', null, 'Terms of use'), h('p', { class: 'muted' }, 'Last changed: ' + UPDATED),
    p('These terms apply when you use Chessora. By creating an account you accept them. The site is run by ', who(), '. Contact: ', mail()),
    h2('What you get'), p('Chessora is free. It offers a chess book, exercises and tools that analyse your own games. Parts of it may change, and parts that depend on chess.com, Lichess or other services can stop working when those services change.'),
    h2('Your account'),
    ul('You must be 15 or older, or have a parent or guardian who agrees and creates the account for you.',
      'Use a real email address, keep your password to yourself, and tell us if you think someone else has used your account.',
      'Link only chess.com and Lichess accounts that are yours.',
      'You can delete your account at any time on the Profile page.'),
    h2('Fair use'), p('Please do not:'),
    ul([b('use the engine, analysis or any other help from this site during a game that is still being played.'), ' That is cheating and can get you banned from the site you play on;'],
      'break into, overload or disturb the site, or collect data from it in a way that does;', 'use it to harass anyone or to break the law.'),
    h2('No promise of results'), p('The material is for learning. We do not promise that you will reach any rating. Engine verdicts, accuracy figures and the site’s own ratings are estimates, are not official, and will not match those of other sites. The book can contain mistakes.'),
    h2('Your content'), p('What you write, such as notes about your games, stays yours. You let us store and show it to you, and nothing more.'),
    h2('Our content'), p('The software, texts, pieces and data come under several licences, some of which let you reuse them. They are listed under ', a('#/licences', 'Licences and credits'), '.'),
    h2('Closing accounts and the site'), p('We may suspend or close an account that breaks these terms, and will say why unless the law prevents it. If we close the site, we will announce it in advance where we can, so you can download your data.'),
    h2('Responsibility'), p('The site is free and provided as it is. We do not guarantee that it is always available or free of errors. As far as the law allows, we are not liable for loss caused by using it or by its being unavailable. This does not limit liability that the law does not let us limit, such as for intent or gross negligence, and it takes away none of the rights you have as a consumer.'),
    h2('Copyright concerns'), p('If you think something here uses your work without permission, write to ', mail(), ' with a link to it and we will look into it promptly.'),
    h2('Not affiliated'), p(NOT_AFFILIATED),
    h2('Changes and law'), p('We may change these terms. We will tell account holders about important changes before they apply, and you can delete your account if you disagree. The law of the operator’s country applies, together with the consumer protection you have where you live.')],

  licences: () => {
    const BY_SA = a('https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 4.0'), CC0 = 'CC0 (public domain dedication)';
    const row = (what, by, lic) => h('tr', null, h('td', null, what), h('td', null, by), h('td', null, lic));
    const table = (...rows) => h('div', { style: { overflowX: 'auto' } }, h('table', { class: 't' }, h('thead', null, h('tr', null, ['What', 'By', 'Licence'].map(x => h('th', null, x)))), h('tbody', null, rows)));
    return [h('h1', null, 'Licences and credits'),
      p('Chessora is built on work that others share freely. Thank you.'),
      h2('Text of the book'),
      p('The chapters are adapted from Wikipedia articles, with other sources named in the notes under each chapter: the originals were shortened, reworded and combined. The opening explanations are excerpts from the Wikibooks book ', a('https://en.wikibooks.org/wiki/Chess_Opening_Theory', 'Chess Opening Theory'), '. Both are by their contributors and under ', BY_SA, '. The text of the book is available under the same licence. Every article is linked on the ', a('#/sources', 'Sources'), ' page; its History tab lists the authors.'),
      p('José Raúl Capablanca, Chess Fundamentals (1921): public domain, from ', a('https://www.gutenberg.org/ebooks/33870', 'Project Gutenberg'), '.'),
      h2('Pieces and typeface'),
      table(row('“Staunty” pieces (unmodified)', ['sadsnake1, from the ', a('https://github.com/lichess-org/lila/tree/master/public/piece/staunty', 'Lichess project')], a('https://creativecommons.org/licenses/by-nc-sa/4.0/', 'CC BY-NC-SA 4.0')),
        row('“Classic” pieces and menu icons', ['Colin M. L. Burnett, from ', a('https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces', 'Wikimedia Commons')], a('vendor/cburnett.LICENSE.txt', 'BSD 3-Clause')),
        row('Inter Tight', 'The Inter Project Authors', a('css/fonts/inter-tight-LICENSE.txt', 'SIL Open Font License 1.1'))),
      h2('Software'),
      table(row('Stockfish.js 19.0.1', ['© Chess.com, LLC and the Stockfish authors. ', a('https://github.com/nmrugg/stockfish.js/tree/v19.0.1', 'Source code')], a('vendor/stockfish/COPYING.txt', 'GPL-3.0')),
        row('chess.js 1.4.0', 'Jeff Hlywa', a('vendor/chess.js.LICENSE', 'BSD 2-Clause')), row('supabase-js', 'Supabase', a('vendor/supabase/LICENSE', 'MIT')),
        row('Chessora’s own code', a('https://github.com/ciki556/Chessora', 'Source code'), 'MIT')),
      h2('Data'),
      table(row('Puzzles', a('https://database.lichess.org/#puzzles', 'Lichess'), CC0), row('Opening names', a('https://github.com/lichess-org/chess-openings', 'Lichess'), CC0),
        row('Endgame tablebase', 'Lichess; Syzygy tablebases by Ronald de Man', 'Public service, used live')),
      h2('Not affiliated'), p(NOT_AFFILIATED, ' Apart from the open-source engine above, no chess.com code or artwork is used.')];
  },
};

export function render(main, args, name) {
  main.append(h('div', { class: 'narrow legal' },
    h('nav', { class: 'sec-tabs always', 'aria-label': 'About and legal' }, LEGAL.map(([id, label]) => h('a', { href: '#/' + id, class: id === name ? 'on' : '', ...(id === name ? { 'aria-current': 'page' } : {}) }, label))),
    PAGES[name]()));
}
