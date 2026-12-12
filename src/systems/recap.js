// Roadmap 142: the day's recap, shown at 6 am before the morning news whether you slept or not (ui/recap.js). What
// you shipped, item by item and grouped by kind (G.S.binItems, kept by systems/economy.js), and your day: skill levels
// gained, fish caught, creatures defeated, neighbours talked to, gold at the start and end of the day. G.S.dayStart
// is the morning's count of each, taken at day:start (or when a farm loads on a day it has none for).
import { G, me } from '../core/game.js';
import { on } from '../core/events.js';
import { ITEM_KIND, BAG_KINDS } from '../data/bag.js';

const sum = (o) => Object.values(o || {}).reduce((a, b) => a + (Number(b) || 0), 0);
export const startOf = (S) => ({ day: S.day, gold: S.gold, fish: sum(S.fishLog), slain: sum(S.slain), skills: [] });
const kindOf = (k) => (BAG_KINDS[ITEM_KIND[k]] ? ITEM_KIND[k] : 'other');

// The recap of the day now ending: { shipped: [{ kind, name, items: [{ k, t, n, value }], value }], total, gold,
// fish, slain, talked: [ids], skills: [{ skill, level }] }.
export function dayRecap(S = me()) {
  const st = S.dayStart?.day === S.day ? S.dayStart : startOf(S), groups = {};
  for (const e of Object.values(S.binItems || {})) (groups[kindOf(e.k)] ||= []).push(e);
  const shipped = Object.keys(BAG_KINDS).filter((k) => groups[k]).map((kind) => {
    const items = groups[kind].sort((a, b) => b.value - a.value);
    return { kind, name: BAG_KINDS[kind].name, items, value: items.reduce((a, e) => a + e.value, 0) };
  });
  const listed = shipped.reduce((a, g) => a + g.value, 0), total = Math.max(S.bin || 0, listed);
  return {
    shipped, total, unlisted: total - listed,   // gold in the bin from before its items were listed (a farm saved before 142)
    gold: { from: st.gold, to: S.gold },
    fish: Math.max(0, sum(S.fishLog) - st.fish), slain: Math.max(0, sum(S.slain) - st.slain),
    talked: Object.entries(S.npcs || {}).filter(([, n]) => n?.talked === S.day).map(([id]) => id),
    skills: st.skills || [],
  };
}

// Something worth a page: anything shipped or done.
export const hasRecap = (rc) => !!rc && (rc.total > 0 || rc.fish > 0 || rc.slain > 0 || rc.talked.length > 0 || rc.skills.length > 0);

// A stack into the bin, or (n and value negative) the last one back out.
export function noteShipped(k, t, n, value) {
  const B = G.S.binItems, id = `${k}|${t}`, e = (B[id] ||= { k, t, n: 0, value: 0 });
  e.n += n; e.value += value;
  if (e.n <= 0) delete B[id];
}

on('day:closing', (report) => { report.recap = dayRecap(me()); });
on('day:end', () => { G.S.binItems = {}; });
on('day:start', () => { G.S.dayStart = startOf(me()); });
on('game:loaded', () => { if (G.S.dayStart?.day !== G.S.day) G.S.dayStart = startOf(me()); });
on('skill:level', ({ skill, level }) => { const st = G.S.dayStart; if (st?.day === G.S.day) st.skills.push({ skill, level }); });
