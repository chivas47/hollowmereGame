// Roadmap 315: the quarry's floor is one picture, laid under everything on the map with `floor: 'quarry'` (data/maps.js):
// paint over it (art/README.md, "The quarry's floor") and the game shows it; no shape or rule comes from it. bare, snow:
// the row each starts at. Until it has loaded, the terrain sheet's quarry stone shows.
export const FLOORS = {
  quarry: { sheet: 'quarry-floor', w: 384, h: 256, bare: 0, snow: 256 },
};
