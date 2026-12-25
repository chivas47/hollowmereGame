// 268: the front of every neighbour's home, by owner (data/homes.js). The picture is in render/houses.js; what the rest
// of the game needs to know about it is here, in px from the top left of its three by two tiles:
//   windows: the glass that lights at night (systems/nightlights.js) and is shuttered in a storm
//     (systems/villageWeather.js); round: a porthole. The picture draws its windows from this list too, so they agree.
//   smoke: the top of its chimney (systems/lively.js).
// A new neighbour's home needs an entry here and a picture there (tests/houses.test.mjs).
import { NIGHT_LIGHTS } from './atmosphere.js';

export const HOUSES = {
  ines:   { windows: [{ x: 9, y: 19, w: 7, h: 7, round: true }, { x: 32, y: 19, w: 7, h: 7, round: true }], smoke: [37, -10] },
  bram:   { windows: [{ x: 7, y: 18, w: 9, h: 7 }, { x: 33, y: 16, w: 9, h: 6 }], smoke: [39, -11] },
  odile:  { windows: [{ x: 6, y: 17, w: 10, h: 7 }], smoke: [37, -7] },
  tavi:   { windows: [{ x: 8, y: -2, w: 7, h: 7 }, { x: 7, y: 18, w: 9, h: 7 }], smoke: [40, -4] },
  nell:   { windows: [{ x: 7, y: 18, w: 8, h: 6 }, { x: 34, y: 15, w: 8, h: 6 }], smoke: [9, -7] },
  rook:   { windows: [{ x: 7, y: 17, w: 9, h: 9, round: true }, { x: 32, y: 17, w: 9, h: 9, round: true }], smoke: [12, -13] },
  esme:   { windows: [{ x: 14, y: 0, w: 20, h: 9 }, { x: 5, y: 16, w: 10, h: 8 }], smoke: [40, -6] },
  kit:    { windows: [{ x: 6, y: 16, w: 9, h: 9, round: true }, { x: 33, y: 20, w: 7, h: 6 }], smoke: [42, -9] },
  lio:    { windows: [{ x: 20, y: -4, w: 8, h: 8, round: true }, { x: 6, y: 18, w: 9, h: 8 }], smoke: [40, -3] },
  pell:   { windows: [{ x: 6, y: 17, w: 9, h: 10 }, { x: 33, y: 17, w: 9, h: 10 }], smoke: [40, -6] },
  juno:   { windows: [{ x: 6, y: 18, w: 9, h: 7 }], smoke: [9, -6] },
  ysolde: { windows: [{ x: 9, y: 20, w: 7, h: 6 }, { x: 32, y: 20, w: 7, h: 6 }], smoke: [24, -10] },
  ferran: { windows: [{ x: 7, y: 15, w: 8, h: 7 }], smoke: [8, -14] },
  tamsin: { windows: [{ x: 7, y: 19, w: 8, h: 6 }, { x: 33, y: 19, w: 8, h: 6 }], smoke: [41, -7] },
  aurel:  { windows: [{ x: 5, y: 18, w: 9, h: 8 }, { x: 34, y: 18, w: 9, h: 8 }], smoke: [8, -9] },
  hester: { windows: [{ x: 7, y: 19, w: 8, h: 7 }, { x: 33, y: 19, w: 9, h: 7 }], smoke: [41, -8] },
  thorne: { windows: [{ x: 32, y: 18, w: 7, h: 6 }], smoke: [5, -13] },
  sabine: { windows: [{ x: 6, y: 18, w: 9, h: 7 }, { x: 32, y: 18, w: 9, h: 7 }], smoke: [8, -8] },
};

// The glass of a window as rectangles, inside its frame (a round one is a cross of two).
export const panes = ({ x, y, w, h, round }) => (round
  ? [{ x: x + 1, y: y + 2, w: w - 2, h: h - 4 }, { x: x + 2, y: y + 1, w: w - 4, h: h - 2 }]
  : [{ x: x + 1, y: y + 1, w: w - 2, h: h - 2 }]);

// The windows of any building on a map that has them, in px from its corner: { x, y, w, h: the glass, panes: what of it
// lights up }. A cottage's are its own; the farmhouse's, the shops' and the lodge's are in data/atmosphere.js.
export const windowsOf = (o) => (o.art === 'cottage'
  ? HOUSES[o.kind].windows.map((w) => ({ x: w.x + 1, y: w.y + 1, w: w.w - 2, h: w.h - 2, panes: panes(w) }))
  : (NIGHT_LIGHTS.windows[o.art]?.glass || []).map(([x, y, w, h]) => ({ x, y, w, h, panes: [{ x, y, w, h }] })));
