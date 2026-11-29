// v382 (roadmap 122a): what every zone's depth bands share (the Hollow's: data/hollow.js; the Sunken Cavern's:
// data/sunken.js). A band list runs top to bottom, each band { id, name, from, to, look, shape, size, ... }; the last
// one goes on for ever (to: Infinity). A band may have a landmark (a hand-built floor, its landmarkAt'th floor) and a
// guardian (its last floor, until beaten). docs/MINES.md.
export const LANDMARK_AT = 10;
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
