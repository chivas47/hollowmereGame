// 244: what a neighbour has said to you lately, so small talk does not come round again while you still remember it.
// Kept on their record as said: the last SAID.keep lines, each as a short number (a line's hash), newest last; no
// record until they have said something. Pure: systems/npcs.js marks, systems/topics.js asks.
export const SAID = { keep: 30 };

const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h; };
export const saidLately = (st) => (line) => !!st.said?.includes(hash(line));
// One of these lines not said lately (r: 0 to 1, which), or null.
export const unsaid = (lines, lately, r) => { const l = (lines || []).filter((x) => !lately(x)); return l[Math.floor(r * l.length)] || null; };
export function markSaid(st, line) {
  const h = hash(line);
  st.said = [...(st.said || []).filter((x) => x !== h), h].slice(-SAID.keep);
}
// A saved record made sound (core/state.js merge).
export const cleanSaid = (v) => (Array.isArray(v) ? v.filter(Number.isInteger).slice(-SAID.keep) : []);
