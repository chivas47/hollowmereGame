// 195: earlier copies of a farm, beside its live save and morning copy (core/state.js): the last few mornings, and
// farms that were replaced (start over, a loaded file, an earlier copy). Each copy is its own storage entry, so one
// that is damaged takes nothing else with it, and a night writes one farm, not all of them. base is the slot's save
// key. Light and import-free: the title screen reads slots through it (core/slots.js).
export const KEEP = { morning: 5, replaced: 3 };

const indexKey = (base) => `${base}-copies`;
const copyKey = (base, id) => `${base}-copy-${id}`;

// Newest first: [{ id, kind, day, gold, farm, name }]
export function copiesOf(base) {
  try { const l = JSON.parse(localStorage.getItem(indexKey(base))); return Array.isArray(l) ? l : []; }
  catch (e) { return []; }   // storage unavailable or a damaged list
}
export const readCopy = (base, id) => localStorage.getItem(copyKey(base, id));

function forget(base, id) {
  localStorage.removeItem(copyKey(base, id));   // first: removing never needs room
  localStorage.setItem(indexKey(base), JSON.stringify(copiesOf(base).filter((c) => c.id !== id)));
}

// Keeps text (a saved farm) as a copy, dropping the oldest of its kind over the limit. A farm never named is not kept.
export function keepCopy(base, kind, text) {
  let d;
  try { d = JSON.parse(text); } catch (e) { return; }
  if (!d?.day || d.profile === null) return;
  const id = Math.max(0, ...copiesOf(base).map((c) => c.id)) + 1;
  copiesOf(base).filter((c) => c.kind === kind).slice(KEEP[kind] - 1).forEach((c) => forget(base, c.id));
  writeSafely(copyKey(base, id), text, [base]);   // an older copy of this farm gives way to a newer one
  try { localStorage.setItem(indexKey(base), JSON.stringify([{ id, kind, day: d.day, gold: d.gold, farm: d.profile?.farm || null, name: d.profile?.name || null }, ...copiesOf(base)])); }
  catch (e) { localStorage.removeItem(copyKey(base, id)); throw e; }   // never a copy the list does not know
}

// Writes a farm: when storage is full the earlier copies give way, this slot's first, oldest
// first, replaced farms last. Throws when there is still no room.
export function writeSafely(key, text, bases) {
  for (;;) {
    try { localStorage.setItem(key, text); return; }
    catch (e) {
      const spare = ['morning', 'replaced'].flatMap((kind) => bases.flatMap((base) => copiesOf(base).filter((c) => c.kind === kind).reverse().map((c) => [base, c.id])))[0];
      if (!spare) throw e;
      forget(...spare);
    }
  }
}

// When to offer a copy as a file, the only kind that outlives the browser's storage: from day 8, then once a season,
// counted from the last file or offer. rec: { saved, asked }, days of this farm.
export const FILE_FROM = 8, FILE_EVERY = 28;
export function fileDue(day, rec) {
  const last = Math.max(0, ...[rec?.saved, rec?.asked].filter((d) => d <= day));   // a later day is another farm's
  return day >= FILE_FROM && (!last || day - last >= FILE_EVERY);
}
