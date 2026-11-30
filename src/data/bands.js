// v382 (roadmap 122a): what every zone's depth bands share (the Hollow's: data/hollow.js; the Sunken Cavern's:
// data/sunken.js). A band list runs top to bottom, each band { id, name, from, to, look, shape, size, ... }; the last
// one goes on for ever (to: Infinity). A band may have a landmark (a hand-built floor, its landmarkAt'th floor) and a
// guardian (its last floor, until beaten). docs/MINES.md.
export const LANDMARK_AT = 10;
// v389 (roadmap 122i): a zone's deepest band (the last: the Hollow's Deep, the Cavern's Abyss) borrows a band above for
// each floor (borrow: their ids), picked by floor and day, and from doubleFrom adds one of its overlays (a mechanic that
// suits any shape) the borrowed band does not already have (a band "has" an overlay when it carries that key: dark,
// ice, tremor, sand). roll(): a roll for this floor and day. Returns { band, overlay }.
export function deepIn(list, floor, roll) {
  const D = list[list.length - 1], id = D.borrow[Math.floor(roll() * D.borrow.length)], from = list.find((b) => b.id === id);   // one roll, not one per band
  if (floor < D.doubleFrom) return { band: from, overlay: null };
  const choices = D.overlays.filter((o) => !from[o]);
  return { band: from, overlay: choices[Math.floor(roll() * choices.length)] || null };
}
// The band floor n is in.
export const bandIn = (list, floor) => list.find((b) => floor >= b.from && floor <= b.to) || list[list.length - 1];
// What floor n is: 'landmark', 'guardian' (only while that band's guardian is unbeaten: beaten, the ids of bands whose
// guardian has fallen) or null (a plain floor of its band).
export function specialAt(list, floor, beaten = []) {
  const b = bandIn(list, floor);
  if (b.landmark && floor === b.from + (b.landmarkAt ?? LANDMARK_AT) - 1) return 'landmark';
  if (b.guardian && floor === b.to && !beaten.includes(b.id)) return 'guardian';
  return null;
}
