// v166 (roadmap 75j, docs/sketches/75j-neighbours-two.md): Tamsin's ranch on the village's east road.
// box: her pens (solid tile ɲ, drawn by render/tiles.js); cows and sheep: where hers stand (scenery, not yours:
// no friendship, no produce).
export const RANCH_PEN = { box: [28, 10, 31, 12], cows: [[29, 11], [31, 12]], sheep: [[30, 10], [28, 12]] };
// v276 (roadmap 92a): they wander inside the rails (systems/pen.js), and graze and look about as yours do (318:
// systems/beastLife.js). speed: px a second; roam: how often one walks on; stay: seconds it stays put (from, to); inset: px kept clear of the rails.
export const PEN_LIFE = { speed: 7, roam: 0.35, stay: [3, 9], inset: { x: 16, top: 4, bottom: 6 } };
