// v396 (roadmap 126): what a status says about itself to a player (the HUD's icons and tooltips, ui/statusBar.js):
// plain data, no DOM. Effects come from the same modifiers the calculator uses, so a tooltip never disagrees with
// the game.
import { ATTRIBUTES } from '../../data/attributes.js';
import { fmtTime } from '../../core/time.js';
import { statusDef, behavior } from './registry.js';
import { peekSet } from './statusSet.js';

const LEVEL_NAMES = { speed: 'Speed', attack: 'Attack', luck: 'Luck', maxEnergy: 'Max energy', talk: 'Talks count double' };
const CONTROL_NAMES = { noAttack: 'Cannot swing or use tools', immobile: 'Cannot move', rooted: 'Cannot move' };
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
    } else if (cfg.type === 'control') {
      effects.push(...Object.keys(cfg.flags).map((f) => CONTROL_NAMES[f] || f));
    } else if (cfg.type === 'periodic') {
      const n = Math.abs(cfg.amount ?? 0) * (cfg.perStack ? rec.stacks : 1), when = cfg.when === 'moving' ? ' while you move' : '';
      if (cfg.apply) effects.push(`${statusDef(cfg.apply)?.name || cfg.apply} every ${cfg.every} s`);
      else effects.push(`${cfg.amount < 0 ? 'Loses' : 'Gains'} ${n} ${cfg.resource}${cfg.damage && cfg.damage !== 'physical' ? ` (${cfg.damage})` : ''} every ${cfg.every} s${when}`);
    } else if (cfg.type === 'shield') effects.push(`Shield ${Math.ceil(rec.data.shield ?? cfg.amount)}`);
    else if (cfg.type === 'chain') effects.push(...cfg.statuses.map((id) => statusDef(id)?.name || id));
    else if (cfg.type === 'threshold') effects.push(`At ${cfg.at} stacks: ${statusDef(cfg.becomes)?.name || cfg.becomes}`);
    else if (behavior(cfg.type).describe) effects.push(behavior(cfg.type).describe(cfg, rec));
  }
  if (def.behaviors.some((cfg) => behavior(cfg.type).mods && !cfg.fromLevels)) effects.unshift(...(peekSet(owner)?.modsOf(rec) || []).map(modText));
  const ends = rec.until !== null ? `until ${fmtTime(rec.until)}` : rec.left !== null ? `${Math.ceil(rec.left)} s` : '';
  return { id: rec.id, name: def.name, icon: def.icon || null, kind: def.kind, stacks: rec.stacks, effects, ends };
}
