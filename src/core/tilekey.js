// 307: the tile a key names. Soil, clutter, forage and what is placed are kept in the save by "x,y", and drawing them
// asked for x and y out of every key every frame: a big farm split and parsed thousands of strings a second. A key
// always names the same tile, so each is worked out once. The answers are shared: read them, never change them.
export function kept(fn, most = 20000) {
  const known = new Map();
  return (k) => {
    let v = known.get(k);
    if (v === undefined) { if (known.size >= most) known.clear(); known.set(k, (v = Object.freeze(fn(k)))); }
    return v;
  };
}
export const tileOfKey = kept((k) => k.split(',').map(Number));   // "x,y" -> [x, y]
