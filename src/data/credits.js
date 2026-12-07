// 137g: the credits roll, from the title screen's Credits button and after Bram's reckoning (ui/credits.js). The
// cast is read from data/npcs.js, so a new neighbour is credited without an edit here. Stardew rolls its credits after
// the year-three evaluation and from its title menu; the words and layout are ours.
export const CREDITS = {
  title: 'Hollowmere Farm',
  sections: [
    { head: 'A game by', lines: ['Nuno'] },
    { head: 'Built with', lines: ['Claude Code'] },
    { head: 'Music and sound', lines: ['Made by the game itself, from its own generators'] },
    { head: 'Type', lines: ['Pixelify Sans, by the Pixelify Sans Project Authors (SIL Open Font License)'] },
    { head: 'The valley', cast: true },   // every neighbour, by name
  ],
  farm: 'And {farmer}, of {farm} Farm',   // the player's own line, when a farm is loaded
  end: 'Thank you for playing.',
  secs: 70,            // how long the roll takes to scroll by; the credits track runs about that long
  hold: 1.2,           // seconds before a key or click can close it, so the press that opened it does not
};
