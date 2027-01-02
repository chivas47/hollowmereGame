// Fishing: face pond water with the rod and press Use to cast.
// wait  -> bobber floats; pressing Use now reels in nothing
// bite  -> short window to press Use (trash comes in at once)
// reel  -> v41: the catch bar. Hold Use to lift your bar, let go and it falls; keep the fish inside it until the
//          meter fills (data/angling.js CATCH). A treasure chest sometimes rises in the column: keep it in the bar too.
// v134: either farmer can fish. 450: each with their own line (core/game.js lineOf: yours, or farmer two's in G.P2): their
// A works theirs, their held A lifts its bar, and it holds them in place; each catch bar shows in its farmer's half.
import { PAD_LABELS } from '../data/gamepad.js';
import { G, mapNow, me, lineOf, setLine } from '../core/game.js';
import { visible } from '../render/views.js';
import { has } from './professions.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify } from '../core/events.js';
import { pay } from '../core/purse.js';
import { addInteraction, addUpdater, addLayer, addPrompt } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { today } from '../core/time.js';
import { FISH, ICE } from '../data/fish.js';
import { ITEMS, counted, plural } from '../data/items.js';
import { CATCH, BAIT, TACKLE, TACKLE_USES, BOBBERS, BOBBER_EVERY, TRASH, TRASH_CHANCE, FISH_TREASURE, LEGEND_CHANCE, BAIT_PRICE } from '../data/angling.js';
import { tier } from '../data/upgrades.js';
import { r } from '../render/pixel.js';
import { drawBubble } from '../render/sprites.js';
import { iconCanvas } from '../render/itemIcons.js';
import { useEnergy, mover } from './world.js';
import { skillLevel } from './skills.js';
import { asFarmer } from './partner.js';
import { addItem } from './quality.js';
import { TILE } from '../data/tiles.js';
import { MAPS } from '../data/maps.js';
import { seasonIn } from '../data/weather.js';   // 271
import { an } from '../core/format.js';

const ENERGY = 8, BITE_WINDOW = 1.1;
const WATER = new Set([TILE.water, TILE.caveWater, TILE.pool]);   // v379: and a sunken ladder's bubbling pool (data/floors.js POOL)   // v368: the Hollow's still cave water (data/hollow.js WATER)

const WHO = ['you', 'p2'];
function end(who = mover()) { setLine(who, null); if (who === 'you') G.lock = false; }
// v140: the line of whoever left comes in; 450: on a new mine floor, the other farmer's down there too (they come along).
on('map:changed', () => { if (lineOf(mover())) end(mover()); });
on('mine:floor', () => { for (const who of WHO) if (lineOf(who) && (who === 'p2' ? G.P2 : G.S).map === 'mine') end(who); });
on('day:start', () => WHO.forEach(end)); on('game:reset', () => WHO.forEach(end));

// In winter the pond freezes: only the ice hole can be fished, and it has ice-only fish too.
const frozen = () => today().season === 'Winter';
const atHole = (tx, ty, mapId) => !!ICE[mapId] && tx === ICE[mapId].x && ty === ICE[mapId].y;
const iced = (mapId) => frozen() && mapId in ICE;   // v163: the Wilds pond, the mere and the village pond freeze

// v42: the season's legendary fish, if you qualify and have not caught it yet.
export function legendHere(ice, water = 'pond') {
  const S = me(), season = today().season;
  return Object.keys(FISH).find((k) => { const f = FISH[k]; return f.legendary && (f.water || 'pond') === water && f.seasons.includes(season) && !!f.ice === !!ice
    && (!f.rain || S.weather === 'rain' || S.weather === 'storm') && skillLevel('fishing') >= f.level && !S.legends.includes(k); }) || null;
}
// v43: which water a map holds: the Wilds pond, the sea at the beach, the river in the forest, the mountain lake.
export const WATERS = { crypt: 'cave', wilds: 'pond', beach: 'sea', forest: 'river', mountain: 'lake', grove: 'grove', sewer: 'sewer', desert: 'desert', island: 'sea', village: 'river', town: 'river', mere: 'mere' };   // v44: the mountain lake; v159: the village pond has the river's fish for now (Nuno, 75c)
// 337: a map not listed holds a pond, or the sea if it has one (the Beach farm).
export const waterOf = (mapId) => WATERS[mapId] || (MAPS[mapId]?.sea ? 'sea' : 'pond');
function pickFish(ice, water = 'pond') {
  const S = me(), season = seasonIn(mapNow(), today().season), legend = legendHere(ice, water);
  if (legend && Math.random() < LEGEND_CHANCE) return legend;
  const wet = S.weather === 'rain' || S.weather === 'storm';
  const pool = Object.entries(FISH).filter(([, f]) => !f.legendary && f.seasons.includes(season) && (f.water || 'pond') === water && (!f.rain || wet) && (!f.map || f.map === mapNow())
    && (!f.spot || (ice && f.spot === 'ice')));
  const total = pool.reduce((s, [, f]) => s + (6 - f.difficulty), 0);
  let roll = Math.random() * total;
  for (const [k, f] of pool) { roll -= 6 - f.difficulty; if (roll <= 0) return k; }
  return pool[0][0];
}

// v41: bait needs the ashwood rod or better, tackle the ironwood rod (Stardew: fiberglass and iridium rods).
export const baitOk = () => G.S.upgrades.rod >= 1;
export const tackleOk = () => G.S.upgrades.rod >= 2;
const tackle = () => (tackleOk() ? G.S.tackle : null);
// Fixes a tackle from the bag to the rod; the one on it (if any, with its wear) goes back to the bag only when unused.
export function fixTackle(k) {
  const S = me();
  if (!TACKLE[k] || !(S.bag[k] > 0) || !tackleOk()) return false;
  if (S.tackle && S.tackleUses >= TACKLE_USES) addItem(S.tackle);
  S.bag[k]--; S.tackle = k; S.tackleUses = TACKLE_USES;
  changed();
  return true;
}
// v42: bait from the stall, Stardew's fish-shop price.
export function buyBait(n) {
  const S = me();
  if (S.gold < BAIT_PRICE * n) return false;
  pay(BAIT_PRICE * n); addItem('bait', n);
  if (!S.bait) S.bait = 'bait';
  changed();
  return true;
}
export const bobberStyles = () => Math.min(BOBBERS.length, 1 + Math.floor(Object.values(G.S.fishLog).reduce((a, n) => a + n, 0) / BOBBER_EVERY));

// The catch bar's height: the rod, its enchantment, mastery, fishing level, the steady-hand profession and a cork bobber.
export function barHeight() {
  const S = me(), bonus = (tier(S, 'rod').zone + (S.toolEnch.rod === 'calm' ? 10 : 0) + (S.mastery.claimed.includes('fishing') ? 10 : 0)) * 0.5;
  return Math.min(CATCH.track - 10, Math.round((CATCH.bar + bonus + skillLevel('fishing') * CATCH.perLevel) * (has('steady') ? 1.3 : 1) * (tackle() === 'corkbob' ? 1.25 : 1)));
}

function startReel(f) {
  if (f.trash) { landTrash(f); return; }
  const d = FISH[f.fish].difficulty, h = barHeight();
  Object.assign(f, { phase: 'reel', prog: CATCH.start, bar: { y: 0, v: 0, h }, fy: h / 2, ft: h / 2, pause: 1, d,   // the fish starts inside your bar
    treasure: Math.random() < CATCH.treasure * (tackle() === 'treasurer' ? 2 : 1) ? { y: 20 + Math.random() * (CATCH.track - 40), prog: 0, got: false } : null });
  notify(`Hold ${f.p2 ? 'A' : 'Use'} to lift the bar; keep the fish inside it.`);
}

function giveTreasure() {
  let roll = Math.random() * FISH_TREASURE.reduce((a, [, c]) => a + c, 0), pick = FISH_TREASURE[0];
  for (const row of FISH_TREASURE) { roll -= row[1]; if (roll <= 0) { pick = row; break; } }
  const [k, , a, b] = pick, n = a + Math.floor(Math.random() * (b - a + 1));
  addItem(k, n);
  emit('gather', { skill: 'fishing', xp: 6 });
  return counted(k, n);
}

function land(f) {
  const S = me(), fish = FISH[f.fish], first = !S.fishLog[f.fish];
  const n = !fish.legendary && BAIT[f.bait]?.double && Math.random() < BAIT[f.bait].double ? 2 : 1;   // v41: wild bait
  if (fish.legendary) S.legends.push(f.fish);   // v42: one of a kind
  addItem(f.fish, n);
  S.fishLog[f.fish] = (S.fishLog[f.fish] || 0) + n;
  const loot = f.treasure?.got ? giveTreasure() : null;
  if (fish.legendary) { emit('sfx', 'levelup'); notify(`A legend! You caught ${fish.name}.`); }
  else notify(`${first ? 'New species! ' : ''}You caught ${n > 1 ? `two ${plural(fish.name)}` : an(fish.name)}.${loot ? ` In the chest: ${loot}!` : ''}`);
  if (tackle() && --S.tackleUses <= 0) { notify(`The ${ITEMS[S.tackle].name.toLowerCase()} wore out.`); S.tackle = null; }
  end();
  emit('sfx', 'catch');
  emit('gather', { skill: 'fishing', item: f.fish, n, xp: 4 + fish.difficulty * 3 });
  emit('fish:landed', { fish: f.fish, n, tx: f.tx, ty: f.ty, map: S.map });   // v379: where it came from (systems/floors.js: the sunken ladder)
  changed();
}
function landTrash(f) {
  addItem(f.trash);
  notify(`You reeled in ${ITEMS[f.trash].name.toLowerCase()}. A recycler could use it.`);
  end();
  emit('gather', { skill: 'fishing', xp: 1 });
  changed();
}
function lose(f) { notify(`The ${FISH[f.fish].name} slipped away.`); emit('sfx', 'miss'); end(); }

export const __start = startReel;   // tests and tools start a reel directly
// Advances only the catch bar (the balance simulator plays it this way).
export function stepReel(dt) { const f = G.fishing; if (f?.phase === 'reel') reel(f, dt); }

// Ends the minigame at once (the balance simulator and tests use it): won, and whether the treasure was taken.
export function finishReel(won, treasure = false) {
  const f = G.fishing;
  if (!f || f.phase !== 'reel') return;
  if (f.treasure) f.treasure.got = treasure;
  if (won) land(f); else lose(f);
}

// While a line is out, Use always goes to fishing.
addInteraction(USE.fishing, () => {
  const f = G.fishing;
  if (!f) return false;
  if (f.phase === 'wait') { notify('You reeled in too early.'); emit('sfx', 'miss'); end(); }
  else if (f.phase === 'bite') startReel(f);
  return true;   // while reeling, holding Use lifts the bar (the updater reads G.useHeld)
});

// Casting. USE.cast beats the can refill (refill) on the same water.
addInteraction(USE.cast, ({ tx, ty, tile, item, mapId }) => {
  if (item !== 'rod' || !WATER.has(tile)) return false;
  const S = me(), ice = iced(mapId) && atHole(tx, ty, mapId);   // v43: the pond freezes; v163: the mere and the village pond too
  if (iced(mapId) && !ice) { notify(ICE[mapId] ? `The water is frozen solid. Fish through the ice hole ${ICE[mapId].where}.` : 'The pond is frozen solid.'); return true; }
  if (!useEnergy(ENERGY)) return true;
  const bait = baitOk() && S.bait && S.bag[S.bait] > 0 ? S.bait : null;
  if (bait) { S.bag[bait]--; if (!S.bag[bait]) notify(`That was your last ${ITEMS[bait].name.toLowerCase()}.`); }
  const wait = (1.5 + Math.random() * 2.5) * (bait ? BAIT[bait].wait : 1) * (tackle() === 'spinner' ? 0.75 : 1);
  G.fishing = { phase: 'wait', t: wait, tx, ty, ice, bait, water: mapId === 'mine' ? G.mineWater || 'cave' : waterOf(mapId), p2: !!G.partnerActing };   // v368: the mine's water is the floor's (systems/mine.js)
  if (!G.partnerActing) G.lock = true;   // the second farmer's line holds them instead (systems/partner.js)
  changed();
  return true;
});

// v135: the HUD's prompt, as the two interactions above: hook a bite on your own line, or cast where a cast would go.
addPrompt(USE.fishing, () => { const f = G.fishing; return f?.phase === 'bite' ? 'Hook it' : null; });
addPrompt(USE.cast, ({ tx, ty, tile, item, mapId }) => {
  if (item !== 'rod' || !WATER.has(tile) || G.fishing) return null;
  return iced(mapId) && !atHole(tx, ty, mapId) ? null : 'Cast your line';
});

function reel(f, dt) {
  const b = f.bar, H = CATCH.track, held = f.p2 ? !!G.P2?.useHeld : !!G.useHeld;
  b.v = Math.max(-CATCH.maxSpeed, Math.min(CATCH.maxSpeed, b.v + (held ? CATCH.lift : -CATCH.fall) * dt));
  b.y += b.v * dt;
  if (b.y < 0) { b.y = 0; b.v = tackle() === 'leadbob' ? 0 : -b.v * CATCH.bounce; }
  if (b.y > H - b.h) { b.y = H - b.h; b.v = -b.v * CATCH.bounce; }
  // the fish picks a new depth now and then and swims toward it; difficult fish dart further and faster
  f.pause -= dt;
  if (f.pause <= 0) {
    const dart = f.d >= CATCH.dart && Math.random() < 0.4;
    f.ft = dart ? Math.random() * H : Math.max(4, Math.min(H - 4, f.fy + (Math.random() - 0.5) * H * 0.6));
    f.pause = CATCH.fishPause(f.d) + Math.random() * 0.5;
    f.fast = dart;
  }
  const step = CATCH.fishSpeed(f.d) * (f.fast ? 2 : 1) * dt;
  f.fy += Math.max(-step, Math.min(step, f.ft - f.fy));
  const inBar = (y) => y >= b.y && y <= b.y + b.h;
  f.prog += inBar(f.fy) ? CATCH.gain * dt : -CATCH.drain * (tackle() === 'trapbob' ? 0.67 : 1) * dt;
  const t = f.treasure;
  if (t && !t.got) {
    if (inBar(t.y)) t.prog += CATCH.treasureGain * dt;
    else if (tackle() !== 'treasurer') t.prog = Math.max(0, t.prog - 0.25 * dt);
    if (t.prog >= 1) { t.got = true; emit('sfx', 'pickup'); }
  }
  if (f.prog >= 1) land(f);
  else if (f.prog <= 0) lose(f);
}

addUpdater((dt) => {
  for (const who of WHO) { const f = lineOf(who); if (f) asFarmer(who, () => workLine(f, dt)); }   // v332: farmer two's line by their own skill, and the catch is theirs
});
function workLine(f, dt) {
  if (f.phase === 'wait') {
    f.t -= dt;
    if (f.t <= 0) {
      f.phase = 'bite'; f.t = BITE_WINDOW;
      if (Math.random() < TRASH_CHANCE) { const k = Object.keys(TRASH); f.trash = k[Math.floor(Math.random() * k.length)]; } else f.fish = pickFish(f.ice, f.water);
      notify(`A bite! Press ${f.p2 ? PAD_LABELS.use : 'Use'}.`); emit('sfx', 'bite');
    }
  } else if (f.phase === 'bite') {
    f.t -= dt;
    if (f.t <= 0) { notify('Something nibbled, then got away.'); emit('sfx', 'miss'); end(); }
  } else reel(f, dt);
}

// The ice hole, drawn on the frozen water in winter (v163: wherever one is cut).
addLayer(12, (c) => {
  const hole = ICE[mapNow()];
  if (!hole || !frozen()) return;
  const X = hole.x * T, Y = hole.y * T;
  // 235: cut through thick ice: a broken pale rim, the ice's own depth on the far side, dark water that stirs, and the
  // blocks that came out of it
  const t = performance.now() / 1000, wob = Math.round(Math.sin(t * 1.3) * 1.5);
  r(c, X + 3, Y + 3, 10, 10, '#eef6fa'); r(c, X + 1, Y + 5, 14, 6, '#eef6fa'); r(c, X + 2, Y + 4, 12, 8, '#eef6fa');
  r(c, X + 4, Y + 4, 8, 8, '#16405c'); r(c, X + 2, Y + 6, 12, 4, '#16405c'); r(c, X + 3, Y + 5, 10, 6, '#16405c');
  r(c, X + 4, Y + 4, 8, 1, '#8fb6cc'); r(c, X + 3, Y + 5, 10, 1, '#6d9ab4'); r(c, X + 2, Y + 6, 2, 1, '#6d9ab4'); r(c, X + 12, Y + 6, 2, 1, '#6d9ab4');
  r(c, X + 5, Y + 8, 7, 3, '#1f5475'); r(c, X + 6 + wob, Y + 8, 3, 1, '#4f8fb4'); r(c, X + 8 - wob, Y + 10, 2, 1, '#3f7a9e');
  r(c, X + 1, Y + 12, 4, 1, '#c3dbe7'); r(c, X + 11, Y + 13, 4, 1, 'rgba(40,80,110,.3)');
  r(c, X + 11, Y + 9, 4, 4, '#a9cbdc'); r(c, X + 11, Y + 9, 4, 2, '#f6fbfd'); r(c, X + 13, Y + 12, 3, 2, '#bcd8e5'); r(c, X + 13, Y + 12, 3, 1, '#ffffff');
});

// Line and bobber, drawn over the player.
addLayer(55, (c) => WHO.forEach((w) => { const f = lineOf(w); if (f && (w === 'p2' ? G.P2 : G.S).map === mapNow()) drawLine(c, f); }));   // 450: where whoever holds it is
function drawLine(c, f) {
  const bx = f.tx * T + 8, dip = f.phase === 'wait' ? Math.round(Math.sin(performance.now() / 300)) : 2;
  const who = f.p2 ? G.P2 || G.S : G.S, tip = f.p2 ? G.P2?.rodTip : G.rodTip;   // v134: from whoever holds the rod
  const by = f.ty * T + 8 + dip, hx = Math.round(tip ? tip.x : who.x), hy = Math.round(tip ? tip.y : who.y - 12);   // v74: from the rod's tip
  c.strokeStyle = 'rgba(244,234,210,.7)'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(hx + 0.5, hy + 0.5); c.lineTo(bx + 0.5, by + 0.5); c.stroke();
  const bob = BOBBERS[Math.min(G.S.bobber || 0, bobberStyles() - 1)] || BOBBERS[0];   // v41: bobber styles
  r(c, bx - 1, by - 1, 3, 3, bob.body); r(c, bx - 1, by - 1, 3, 1, bob.top);
  if (f.phase === 'bite') drawBubble(c, who.x, who.y);
}

// v41: the catch bar, a column of water at the right of the screen with your bar, the fish and its meter.
addLayer(90, (c) => {
  const f = lineOf(G.drawing?.who);   // 450: in the half of whoever is reeling
  if (!f || f.phase !== 'reel') return;
  const v = visible(), H = CATCH.track, x = G.drawing?.who === 'p2' ? v.x + 24 : v.x + v.w - 52, top = v.y + Math.max(12, Math.min(84, v.h - H - 12)), bottom = top + H;   // v156: at the right of your view, wherever the camera is; 450: at the left of farmer two's, and lower down, clear of the clock and the meters
  r(c, x - 8, top - 8, 44, H + 16, 'rgba(28,23,18,.92)');
  r(c, x - 8, top - 8, 44, 1, '#54463a'); r(c, x - 8, top + H + 7, 44, 1, '#54463a');
  r(c, x, top, 16, H, '#1f4f70'); r(c, x + 2, top, 1, H, '#2a6188');
  r(c, x, bottom - f.bar.y - f.bar.h, 16, f.bar.h, 'rgba(134,184,106,.75)'); r(c, x, bottom - f.bar.y - f.bar.h, 16, 1, '#c8e6a8');
  if (f.treasure && !f.treasure.got) {
    const ty = bottom - f.treasure.y;
    r(c, x + 4, ty - 4, 8, 6, '#8a5a32'); r(c, x + 4, ty - 4, 8, 2, '#e9b44c');
    r(c, x + 4, ty + 3, Math.round(8 * f.treasure.prog), 1, '#e9b44c');
  }
  const fy = bottom - f.fy;
  c.drawImage(iconCanvas(f.fish, 'fish', { dark: !me().fishLog[f.fish] }), x, Math.round(fy) - 8);   // 302: the fish itself, or its shape while you have never caught one, as in the Fish log
  r(c, x + 22, top, 6, H, '#3a3025');
  const m = Math.round(H * Math.max(0, Math.min(1, f.prog)));
  r(c, x + 22, bottom - m, 6, m, f.prog > 0.3 ? '#86b86a' : '#e9862a');
});
