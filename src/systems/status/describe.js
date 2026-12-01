// v396 (roadmap 126): what a status says about itself to a player (the HUD's icons and tooltips, ui/statusBar.js):
// plain data, no DOM. Effects come from the same modifiers the calculator uses, so a tooltip never disagrees with
// the game.
import { ATTRIBUTES } from '../../data/attributes.js';
import { fmtTime } from '../../core/time.js';
import { statusDef, behavior } from './registry.js';
import { peekSet } from './statusSet.js';

const LEVEL_NAMES = { speed: 'Speed', attack: 'Attack', luck: 'Luck', maxEnergy: 'Max energy', talk: 'Talks count double' };
const pct = (v) => `${v > 0 ? '+' : ''}${Math.round(v * 100)}%`;
function modText([attr, op, v]) {
  const name = ATTRIBUTES[attr]?.name || attr;
  if (op === 'flat') return ATTRIBUTES[attr]?.kind === 'chance' ? `${name} ${pct(v)}` : `${name} ${v > 0 ? '+' : ''}${v}`;
  if (op === 'addPct') return `${name} ${pct(v)}`;
  if (op === 'mulPct') return `${name} ${pct(v)}`;
  return `${name} set to ${v}`;
}

export function describeStatus(owner, rec) {
  const def = statusDef(rec.id), effects = [];
  for (const cfg of def.behaviors) {
    if (cfg.type === 'modify' && cfg.fromLevels) {
      for (const [k, n] of Object.entries(rec.params?.levels || {})) effects.push(k === 'talk' ? LEVEL_NAMES.talk : `${LEVEL_NAMES[k] || ATTRIBUTES[k]?.name || k} +${n}`);
    } else if (cfg.type === 'modify') {
      for (const m of peekSet(owner)?.modsOf(rec) || []) effects.push(modText(m));
    } else if (cfg.type === 'control') {
      effects.push(...Object.keys(cfg.flags).map((f) => f[0].toUpperCase() + f.slice(1)));
    } else if (cfg.type === 'shield') effects.push(`Shield ${Math.ceil(rec.data.shield ?? cfg.amount)}`);
    else if (behavior(cfg.type).describe) effects.push(behavior(cfg.type).describe(cfg, rec));
  }
  const ends = rec.until !== null ? `until ${fmtTime(rec.until)}` : rec.left !== null ? `${Math.ceil(rec.left)} s` : '';
  return { id: rec.id, name: def.name, icon: def.icon || null, kind: def.kind, stacks: rec.stacks, effects, ends };
}
