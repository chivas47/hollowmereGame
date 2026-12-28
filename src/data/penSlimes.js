// 339: how the slimes in the pen pass the time (systems/penSlimes.js) and what they look like (render/penSlimes.js).
// Looks only: a slime's colour is its place in line and says nothing about its gel.
export const SLIME_LIFE = {
  left: 9, right: 55, top: 9, bottom: 36,          // where their feet may be, px from the pen's first tile
  keep: [[0, 26, 30, 50], [40, 30, 64, 50]],       // clear of the trough and of the gel (x0, y0, x1, y1)
  room: 9, deep: 1.7,                              // px between two of them, side to side; front to back counts this much more
  hop: 0.5, far: [5, 11], lift: 5,                 // seconds a hop takes, the px it covers, how high it goes
  wait: [0.8, 5.5], late: { from: 20 * 60, wait: [8, 30] },   // seconds between hops; from eight in the evening they doze
};
// [dark, body, light, shine] each; most are the green of the gel they leave.
const GREEN = ['#4a8f42', '#74c264', '#9ade86', '#dcf8cc'], TEAL = ['#3a7a68', '#5aae94', '#84d0b4', '#d4f4e8'], LIME = ['#6a8a38', '#9cbc54', '#c2d87c', '#f0f8cc'];
export const SLIME_COLOURS = [GREEN, TEAL, LIME, GREEN, ['#a07238', '#d0a054', '#e8c484', '#fcf0d0'], GREEN, TEAL, ['#4a6e92', '#6c9ac0', '#98c0dc', '#e0f2fc'], LIME, GREEN];
