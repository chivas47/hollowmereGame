// Plug-in points. A system registers what it adds; nothing else needs editing.

// Interactions: what happens when the player presses Use.
// Higher priority runs first. Return true to stop the chain.
const interactions = [];
export function addInteraction(priority, fn) {
  interactions.push({ priority, fn });
  interactions.sort((a, b) => b.priority - a.priority);
}
export function runInteractions(ctx) {
  for (const i of interactions) if (guarded(i, ctx)) return true;
  return false;
}
export const interactionList = () => [...interactions];   // 237: in the order they are asked (tests/use-order.test.mjs)

// 371: what a save keeps that a system must check before it is used (core/ cannot import systems/): fn(saved) -> what is
// kept of it, asked by core/state.js merge(). A part whose system is not loaded (a test, a tool) is kept as saved, never lost.
const saveChecks = new Map();
export const addSaveCheck = (part, fn) => { saveChecks.set(part, fn); };
export const checkSaved = (part, saved) => (saveChecks.has(part) ? saveChecks.get(part)(saved) : saved);

// Render layers: z below 50 draws under characters, 50 and above draws over them.
// 372: OUTLINE_Z: the last under everyone, and the first over them (the outline of the tile you face, systems/reach.js).
export const OUTLINE_Z = { under: 49.5, over: 49.9 };
const layers = [];
export function addLayer(z, fn) {
  layers.push({ z, fn });
  layers.sort((a, b) => a.z - b.z);
}
export function drawLayers(c, minZ, maxZ) {
  for (const l of layers) if (l.z >= minZ && l.z <= maxZ) guarded(l, c);
}
export function* layerSteps(c, minZ, maxZ) {   // 363: the same, stopping after each (render/rehearse.js)
  for (const l of [...layers]) if (l.z >= minZ && l.z <= maxZ) { guarded(l, c); yield; }
}

// 372: what is painted into a map's kept picture under its art, besides the renderer's own (the shadows' pools,
// systems/castshadows.js): fn({ g, mapId, tiles }), tiles a list of [x, y] when only those are painted again, else null.
const stills = [];
export function addStill(fn) { stills.push({ fn }); }
export function paintStills(g, mapId, tiles) { for (const s of stills) guarded(s, { g, mapId, tiles }); }

// One system that throws must not stop the rest, or the frame loop with them (a touch-only slip in the guide's line
// froze the game for good). Each failing updater, layer, interaction or prompt is reported once, with its error, and
// skipped that time; what the others return is passed on.
const failed = new WeakSet();
export function guarded(u, arg) {
  try { return u.fn(arg); }
  catch (e) {
    if (failed.has(u)) return undefined;
    failed.add(u);
    console.error('A game system failed and was skipped:', e);
    return undefined;
  }
}

// Lighting (systems/lighting.js, data/lighting.js for the shapes): what darkens the map being drawn and what lights
// it. fn(ctx) gets { mapId, map, view (the world rect drawn), viewer (the farmer it follows), t (seconds), minute }
// and returns a list (or null): addDark's of darks { rgb, alpha, rect?, deep? }, addLight's of lights. Each system
// answers only for the maps it knows (indoors for rooms, the mine for its floors, the night lights outside).
const darks = [], lights = [];
export function addDark(fn) { darks.push({ fn }); }
export function addLight(fn) { lights.push({ fn }); }
const gather = (list, ctx) => {
  const out = [];
  for (const p of list) {
    try { const got = p.fn(ctx); if (got) for (const x of got) out.push(x); }
    catch (e) { if (!failed.has(p)) { failed.add(p); console.error('A game system failed and was skipped:', e); } }
  }
  return out;
};
export const collectDarks = (ctx) => gather(darks, ctx);
export const collectLights = (ctx) => gather(lights, ctx);

// 312: what a map's first frame would work out and keep (its lights' reach, its rocks' pictures), done a little a frame
// before you see it (render/renderer.js arrive): function* fn(mapId), yielding wherever it may stop for a moment. What is
// left out here is simply worked out in the first frame that needs it.
const arrivals = [];
export function addArrival(fn) { arrivals.push({ fn }); }
export function* arrivalSteps(mapId) {
  for (const a of arrivals) {
    try { yield* a.fn(mapId); }
    catch (e) { if (!failed.has(a)) { failed.add(a); console.error('A game system failed and was skipped:', e); } }
  }
}

// Entities: things drawn sorted by their y (player, NPCs, animals later). An entity that stands on the ground carries
// its shadow's caster as `shadow` (one or a list; systems/castshadows.js casterOf, data/casters.js).
const entityProviders = [];
export function addEntities(fn) { entityProviders.push({ fn }); }
export const collectEntities = () => gather(entityProviders, undefined);
export function* entitySteps() {   // 363: the same list, stopping after each system's (render/rehearse.js)
  const out = [];
  for (const p of [...entityProviders]) { out.push(...gather([p], undefined)); yield; }
  return out;
}
// 198: draws them in the order given. One that throws is skipped (reported once an error), and what it left moved or
// faded on the canvas is put back for the next.
const badDraws = new Set();
export function drawEntities(c, list) {
  const at = c.getTransform();
  for (const e of list) {
    try { e.draw(c); }
    catch (err) {
      c.setTransform(at); c.globalAlpha = 1;
      if (!badDraws.has(err.message)) { badDraws.add(err.message); console.error('Something could not be drawn and was skipped:', err); }
    }
  }
}
// Roadmap 179: casters of what a layer draws standing on the ground (the birds on the grass), for the map being drawn:
// fn() returns a list of casters (data/casters.js) or null.
const casterProviders = [];
export function addCasters(fn) { casterProviders.push({ fn }); }
export const collectCasters = () => gather(casterProviders, undefined);

// Updaters: called every frame while the game is not paused.
// The hostile world (monsters and their shots, timed hazards, bombs, night spawns) registers with addWorldUpdater:
// those stand still while the world is held. A hold is a reason the farmer cannot act (addHold: a cutscene,
// systems/cutscene.js), so nothing moves on, hurts or traps them meanwhile; health.js also refuses harm while held.
// Everything else (the scene itself, the HUD, animation) keeps running. Order of registration is kept.
const updaters = [], holds = [];
export function addUpdater(fn) { updaters.push({ fn, world: false }); }
export function addWorldUpdater(fn) { updaters.push({ fn, world: true }); }
export function addHold(fn) { holds.push(fn); }
export const worldHeld = () => holds.some((h) => h());
export function runUpdaters(dt) {
  const held = worldHeld();
  for (const u of updaters) if (!(u.world && held)) guarded(u, dt);
}

// 433: who stands about on a map (the pet, the animals, the neighbours): fn(mapId) returns a list of { x, y } (px, at the
// feet) or null. Asked by whatever must not point at, or put something on, a tile somebody is on.
const standers = [];
export function addStanders(fn) { standers.push({ fn }); }
export const standing = (mapId) => gather(standers, mapId);

// v112: prompts, what Use would do on the faced tile, for the HUD. Mirrors addInteraction's priorities:
// fn(ctx) returns a short verb phrase ("Talk to Mara") or null. Nothing runs; it only describes.
const prompts = [];
export function addPrompt(priority, fn) {
  prompts.push({ priority, fn });
  prompts.sort((a, b) => b.priority - a.priority);
}
export function promptFor(ctx) {
  for (const p of prompts) { const s = guarded(p, ctx); if (s) return s; }
  return null;
}
