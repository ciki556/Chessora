// What the knight says on the tour. on: what to light up (the first one that is visible); without it he speaks from the middle.
export const steps = name => [
  { face: 'happy', title: name ? `Hi, ${name}!` : 'Hi there!', text: 'I am your knight. Come along, I will show you around. It takes half a minute.', next: 'Show me' },
  { on: ['.home-next'], face: 'happy', title: 'Start here', text: 'Your next exercise is always waiting right here. One tap and you are training.' },
  { on: ['.home-later'], face: 'calm', title: 'Your plan for today', text: 'Six short exercises a day. Do all of them or just one, in any order.' },
  { on: ['.home-streak'], face: 'wow', title: 'Keep the fire burning', text: 'Finish one exercise a day and your streak grows. Miss a day and it goes out.' },
  { on: ['#sections', '#nav', '#fab'], face: 'think', title: 'Find everything', text: 'The book, openings, puzzles, endgames and a sparring partner are all in the menu.' },
  { on: ['.home-prof'], face: 'wow', title: 'Bring your own games', text: 'Link chess.com and I will turn your own mistakes into puzzles.' },
  { face: 'happy', title: 'Your move!', text: 'That is all. Ready for your first exercise?', next: 'Start training', end: '.home-next', alt: ['Link chess.com', '#/profile'] },
];
