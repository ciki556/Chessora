// What the knight says on the tour. on: what to light up (the first one that is visible); without it he speaks from the middle.
// act: his number at this stop (acts.js). end: what the last button opens. alt: a second button there.
export const steps = name => [
  { act: 'comet', face: 'happy', title: name ? `Hi, ${name}!` : 'Hi there!', text: 'I am your knight. Come along, I will show you around. It takes half a minute.', next: 'Show me' },
  { act: 'stamp', on: ['.home-next'], face: 'happy', title: 'Start here', text: 'Your next exercise is always waiting right here. One tap and you are training.' },
  { act: 'rows', on: ['.home-later'], face: 'happy', title: 'Your plan for today', text: 'A few short exercises every day. Do all of them or just one, in any order.' },
  { act: 'fire', on: ['.home-streak'], face: 'wow', title: 'Keep the fire burning', text: 'Finish one exercise a day and your streak grows. Miss a day and it goes out.' },
  { act: 'orbit', on: ['#sections', '#nav', '#fab'], face: 'happy', title: 'Find everything', text: 'The book, openings, puzzles, endgames and a sparring partner are all in the menu.' },
  { act: 'badge', on: ['.home-prof'], face: 'wow', title: 'Bring your own games', text: 'Link chess.com or Lichess and I will turn your own mistakes into puzzles.' },
  { act: 'crown', face: 'happy', title: 'Your move!', text: 'That is all. Ready for your first exercise?', next: 'Start training', end: '.home-next', alt: ['Link my games', '#/profile'] },
];
