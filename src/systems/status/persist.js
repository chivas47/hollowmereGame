// v396 (roadmap 126): what of the player's statuses a save keeps. The records are plain data already
// (G.S.status.player); loading checks each one: a status no longer defined, one marked save: false (it belongs to a
// moment: a stun, a burst of speed) or one with broken numbers is dropped, never guessed at.
import { addSaveCheck } from '../../core/registry.js';
import { statusDef, behavior } from './registry.js';
import { seenSeq } from './statusSet.js';
import './behaviors.js';   // 237: a saved record needs them

const num = (v) => (v === null ? null : Number.isFinite(v) ? v : undefined);
export function loadRecords(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const r of list) {
    const def = r && statusDef(r.id);
    if (!def || def.save === false) continue;
    const left = num(r.left ?? null), until = num(r.until ?? null);
    if (left === undefined || until === undefined || !Number.isFinite(r.seq)) continue;
    if (def.clock === 'game' ? until === null : until !== null) continue;
    const ticks = def.behaviors.map((cfg, j) => { const b = behavior(cfg.type); return b.every ? (Number.isFinite(r.ticks?.[j]) ? r.ticks[j] : b.every(cfg)) : null; });
    seenSeq(r.seq);
    out.push({ id: r.id, seq: r.seq, stacks: Number.isFinite(r.stacks) && r.stacks >= 1 ? Math.floor(r.stacks) : 1, left, until,
      params: r.params && typeof r.params === 'object' ? Object.freeze({ ...r.params }) : null,
      src: typeof r.src === 'string' ? r.src : null, ticks, data: r.data && typeof r.data === 'object' ? { ...r.data } : {} });
  }
  return out.sort((a, b) => a.seq - b.seq);
}
addSaveCheck('statuses', loadRecords);   // 371: for core/state.js merge()
