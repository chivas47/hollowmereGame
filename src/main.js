// Entry point. Importing a system registers it; remove an import to switch a feature off.
import { G } from './core/game.js';
import { emit, changed, on, onAny } from './core/events.js';
import { runUpdaters } from './core/registry.js';
import { load, merge } from './core/state.js';
import { draw, arrive, arriving } from './render/renderer.js';
import { dimmer, clearing } from './render/veil.js';
import { pacer, step, HALF } from './core/pace.js';
import { speed } from './core/meter.js';

// 372: these register right after the renderer and before every other system, in this order: of two layers, listeners
// or updaters that tie, the one registered first runs first, so the light, the shadows and the great trees go ahead of
// the rest.
import './systems/status/index.js';
import './systems/world.js';
import './systems/lighting.js';
import './systems/castshadows.js';
import './systems/elders.js';

// Systems (who answers Use first is data/useOrder.js, not the order here)
import './systems/layouts.js';   // first: rebuilds the farm grid before other systems write into it
import './systems/sites.js';     // second: moves building footprints and writes building tiles
import './systems/player.js';
import './systems/clock.js';
import './systems/sanity.js';   // roadmap 138a
import './systems/visions.js';   // roadmap 138b
import './systems/effects.js';
import './systems/animation.js';   // v74: action poses, combos, pickups, particles, screen shake
import './systems/farming.js';
import './systems/gardenpots.js';   // v217
import './systems/surprises.js';    // v218
import './systems/seeds.js';
import './systems/forage.js';
import './systems/buildings.js';
import './systems/economy.js';
import './systems/npcs.js';
import './systems/chatter.js';
import './systems/snowballs.js';   // 134e
import './systems/neighbourTalk.js';   // 134g
import './systems/news.js';   // v153: what you did, for tomorrow's talk
import './systems/valley.js';   // 143: the valley remembers (milestones, Aurel's statues)
import './systems/show.js';   // 146: the Grange Fair's livestock class
import './systems/history.js';   // 144: the history behind the artifacts (Aldous's era scenes)
import './systems/recap.js';   // 142: the day's recap at 6 am
import './systems/homes.js';   // v76: the neighbours' cottages
import './systems/venues.js';   // v98: buildings you walk into
import './systems/reach.js';   // v306: Use reaches the nearest thing, not only the exact tile in front
import './systems/seats.js';   // v305: sitting on chairs, sofas and benches
import './systems/guide.js';   // v308: the guided first day
import './systems/tips.js';   // v311: first-time tips
import './systems/musicDirector.js';   // v318: which music plays (data/musicTracks.js); audio/music.js plays it
import './systems/fishing.js';
import './systems/upgrades.js';
import './systems/livestock.js';
import './systems/coop.js';
import './systems/mine.js';
import './systems/caveHeight.js';   // roadmap 190: rocks and set-pieces taller than you
import './systems/caveMood.js';   // roadmap 161: each cave band's air and light
import './systems/lighting.js';   // the lighting engine: one pass for every dark and light, light spreading past walls
import './systems/castshadows.js';   // roadmap 179: shadows on the ground, from the casters and the lights
import './systems/skylight.js';   // the light of the hour over the open air
import './systems/caveLight.js';   // roadmap 164: what glows in a cave lights it
import './systems/ice.js';
import './systems/rifts.js';
import './systems/sinkholes.js';   // v382 (roadmap 122a): the Drifts' sinking sand
import './systems/tombs.js';   // v386 (roadmap 122f): the Buried Streets' sealed tombs
import './systems/tremors.js';   // v387 (roadmap 122g): the Umbrite Veins' tremors
import './systems/floods.js';   // v388 (roadmap 122h): the Drowned Necropolis' rising water
import './systems/quench.js';   // v390 (roadmap 123a): cooling the Vent's lava with the watering can
import './systems/vents.js';   // v391 (roadmap 123b): the Bellows' fire vents
import './systems/gusts.js';   // v392 (roadmap 123c): the Ash Slopes' gusts and ledges
import './systems/smoke.js';   // v393 (roadmap 123d): the Smoke Crown's smoke
import './systems/crystals.js';
import './systems/floors.js';   // v376: floor types, the marked ladders, the key and the cursed chest   // v372: the Crystal Hollows' singing crystals and the Geode Cathedral's anvil   // v371: the Magma Rifts' crumbling bridges and the Forge Ruin's smelter   // v369: ice in the Frost Halls (sliding, the cleats' peg)
import './systems/cheats.js';   // v363: cheat mode for testing (the code word, ui/input.js)
import './systems/status/index.js';   // v396 (roadmap 126): status effects
import './systems/afflictions.js';   // v397 (roadmap 127): creatures' debuffs
import './systems/health.js';
import './systems/gear.js';
import './systems/monsters.js';
import './systems/lairs.js';   // 263: each guardian's own fight and what helps you in its room
import './systems/bossScenes.js';   // 319: a named foe is met: its scene, the first time
import './systems/lairMood.js';   // 264: how each guardian's room feels
import './systems/specials.js';   // v227: weapon specials
import './systems/placeables.js';
import './systems/crafting.js';
import './systems/sprinklers.js';
import './systems/artisan.js';
import './systems/barn.js';
import './systems/skills.js';
import './systems/quests.js';
import './systems/festivals.js';
import './systems/festivalSet.js';
import './systems/village.js';
import './systems/projects.js';
import './systems/greenhouse.js';
import './systems/mill.js';
import './systems/ponds.js';
import './systems/penSlimes.js';   // 339: the slimes in the pen, alive
import './systems/helpers.js';
import './systems/statue.js';     // v169: the fortune statue
import './systems/attic.js';      // v172: the attic ladder
import './systems/train.js';      // v179: the goods train
import './systems/birthday.js';   // v174: the birthday dinner
import './ui/birthday.js';
import './ui/guide.js';   // v308: the guided first day's line
import './ui/tips.js';   // v311: the first-time tip card
import './systems/professions.js';
import './systems/cooking.js';
import './systems/hotbarItems.js';
import './systems/lively.js';   // v302: chimney smoke, the fountain, mill sails, the clock, pond rings, sprinklers, surf, lamps   // v300: the item slots on the hotbar
import './systems/trees.js';
import './systems/giants.js';
import './systems/rustle.js';   // grass you walk through rustles (the farm's grass, the tufts elsewhere)
import './systems/clearing.js';
import './systems/weather.js';
import './systems/farmPerks.js';
import './systems/pets.js';
import './systems/stable.js';
import './systems/house.js';
import './systems/hints.js';   // v101: hints for when you are stuck
import './systems/undo.js';
import './systems/clothing.js';
import './systems/outfits.js';   // 180f
import './systems/persona.js';   // 180g
import './systems/faces.js';   // 180h
import './systems/salon.js';   // 180i
import './systems/treasure.js';
import './systems/guild.js';
import './systems/bestiary.js';   // 85c: kinds met and their drops
import './systems/nightfolk.js';   // 85j: seasonal night creatures
import './systems/duskmarch.js';   // v303: the woods and graveyard west of the village and town
import './systems/graveyard.js';   // 204: Mournfield: its yews and ruins, the epitaphs, the mourners and the founders' tomb
import './systems/briarwild.js';   // 203: the Briarwild: its roots, the Turnabout, the Fen, the Thornback and the chest
import './systems/catacombs.js';   // 97c: the crypt key in three pieces, the north tomb, the chapel catacombs
import './systems/forge.js';
import './systems/books.js';
import './systems/pots.js';
import './systems/areas.js';
import './systems/cutscene.js';   // v240 (roadmap 84a): cutscenes
import './systems/heartScenes.js';   // v245 (84f): heart scenes at the neighbour's door
import './systems/quarry.js';
import './systems/hidden.js';
import './systems/stalls.js';   // v165: the Saturday stalls
import './ui/stalls.js';
import './systems/cat.js';   // v164: Pudding, the village cat
import './systems/mere.js';   // v160: the mere's boathouse (v161: Garrow's counter)
import './ui/boathouse.js';   // v161
import './systems/town.js';
import './systems/mail.js';
import './systems/marriage.js';
import './systems/family.js';
import './systems/restoration.js';
import './systems/orders.js';
import './systems/challenges.js';
import './systems/desert.js';
import './systems/dunewinds.js';   // 279: the wind, the lost wagon and the surveyor's pages
import './systems/sunstair.js';   // 279: the twelve halls under the vault
import './systems/sunPieces.js';   // 278: the mirrors, eyes, doors and chests, drawn
import './systems/dunes.js';   // 276: the sands beyond the coach's end, the three discs and the Sun Vault
import './systems/island.js';
import './systems/nuts.js';
import './systems/isle.js';   // 271
import './systems/growth.js';   // 275, 281
import './systems/street.js';   // 353, 354
import './systems/museum.js';
import './systems/market.js';   // v69
import './systems/theatre.js';   // v70
import './systems/storage.js';   // v71: chests, signs, the farm computer, the lost and found
import './systems/hopes.js';   // 209: the valley's hopes: what to aim for, and Tavi's scene
import './systems/journal.js';   // v114: story, quest log, places found, map pins
import './systems/firstweek.js';   // v122: the first week's goals
import './systems/reckoning.js';   // v128: Bram's reckoning
import './systems/partner.js';   // v129: the second farmer
import './systems/atmosphere.js';   // v72: waterfalls, splashes, lightning, wildlife
import './systems/pen.js';   // v276: the village pen's sheep and cows
import './systems/water.js';   // v102: moving water and reflections
import './systems/sway.js';   // v103: wind in grass, trees and washing
import './systems/villageWeather.js';   // 134j: the village in the weather
import './systems/falling.js';   // v104: petals, fluff, leaves and snow drifting down
import './systems/elders.js';   // 206: the great trees at the maps' edges
import './systems/nightlights.js';   // v105: lit windows, lamp posts and lantern light outdoors
import './systems/shortcuts.js';   // v106: the ridge path between the town and the mountain, behind a fallen trunk
import './systems/signs.js';   // v107: signposts and handmade notices outdoors
import './systems/wing.js';   // v108: the town reacts to the old wing; the cart line
import './systems/shore.js';   // 210: the beach: Rook's boat afloat, the light on the point, the driftwood fire
import './systems/vignettes.js';   // v111: small stories outdoors
import './systems/sights.js';   // 205: looking round the town
import './systems/traditions.js';   // v110: the wishing stone and the Lantern Float
import './systems/roomPictures.js';   // 304: the greenhouse, farm cave, shrine, attic and shed: what stands in them, their light
import './systems/indoors.js';   // v100: indoor light, windows, rain on the glass

// UI
import './ui/toast.js';
import './ui/fieldnotes.js';   // v287: the goal and notices clear of the field on phones
import './ui/hudPrefs.js';   // v112: HUD size and visibility
import './ui/hud.js';
import './ui/statusBar.js';   // v396 (roadmap 126): status icons
import './ui/hurt.js';   // v281: the red edge and heartbeat when hurt
import './ui/bossCard.js';   // 264: a guardian's name, health and hint
import './ui/goal.js';   // v112: the objective reminder
import './ui/prompt.js';   // v112: what Use will do
import './ui/dialogs.js';
import './ui/inventory.js';
import './ui/workshop.js';
import './ui/reforge.js';   // v403 (roadmap 128e): Corvin's bench
import './ui/mine.js';
import './ui/crafting.js';
import './ui/barn.js';
import './ui/mill.js';
import './ui/ponds.js';
import './ui/helpers.js';
import './ui/professions.js';
import './ui/cooking.js';
import './ui/village.js';
import './ui/creation.js';
import './ui/house.js';
import './ui/hints.js';
import './ui/clothing.js';
import './ui/guild.js';
import './ui/bestiary.js';   // 85c: the journal's Creatures tab
import './ui/forge.js';
import './ui/books.js';
import './ui/trader.js';
import './ui/town.js';
import './ui/social.js';
import './ui/menu.js';   // v96: the pause menu
import './ui/controls.js';   // v119: changing keys
import './ui/itchNotice.js';   // v233: on itch.io, saves live in this browser
import './ui/arrival.js';   // v122: the arrival scene
import './ui/cutscene.js';   // v240: cutscenes' bars, lines, titles and fades
import './ui/motion.js';   // v125: motion settings
import './ui/difficulty.js';   // the difficulty setting (Farms page)
import './ui/shadows.js';   // roadmap 138c: shadows and the Shadows setting (Farms page)
import './systems/restore.js';   // roadmap 138d: farm life restores sanity
import './ui/gamepad.js';   // v126: controller support
import './ui/slots.js';   // v127: save slots
import './ui/otherTab.js';   // 199: one tab plays a farm at a time
import './ui/morningUpdate.js';   // 202: takes up a newer version in the morning
import './ui/reckoning.js';   // v128: Bram's reckoning
import './ui/credits.js';     // 137g: the credits roll
import './ui/family.js';
import './ui/restoration.js';
import './ui/desert.js';
import './ui/island.js';
import './ui/nuts.js';
import './ui/isle.js';   // 271
import './ui/museum.js';
import './ui/market.js';
import './ui/theatre.js';
import './ui/journal.js';   // v114: the journal's Quests, Story, Map and People tabs
import './ui/storage.js';   // v71
import './ui/shipbin.js';   // v236: the shipping bin's picker
import './ui/arcade.js';
import './ui/carts.js';   // v108: the cart line
import { buildHotbar } from './ui/hotbar.js';
import { initInput } from './ui/input.js';
import { initDebug } from './ui/debugPanel.js';
import './ui/speedReadout.js';   // 365
import { initSound } from './ui/sound.js';
import { initSaveFile } from './ui/saveFile.js';
import './audio/sfx.js';
import { ambienceFrom } from './audio/ambience.js';   // v72
import { ambienceContext, ambienceScene } from './systems/ambienceDirector.js';
import './audio/footsteps.js';   // v109: footsteps by surface
import { $ } from './ui/dom.js';
import { openTitle, closeTitle } from './ui/title.js';   // v271 (89b)
import { preloadSheets } from './render/sheets.js';
import { SHEET_FILES, SHEETS_LATE } from './data/sprites.js';
import { freeShutIn } from './systems/world.js';

const canvas = $('#game'), ctx = canvas.getContext('2d', { alpha: false }), pace = pacer();   // 308: nothing shows through the field, so nothing need be blended under it
let last = 0, stale = true;
// v400: under a dialog or the menu the world holds still, so it is drawn again only when something happens (any
// event: a change of state, tiles, the map, a setting) or the window changes size, not sixty times a second behind
// the dialog. A dialog with work to show (the equipment screen) no longer competes with the world for each frame.
onAny(() => { stale = true; });
addEventListener('resize', () => { stale = true; });
on('game:loaded', () => { freeShutIn(G.S); freeShutIn(G.S.partner?.at); });   // 304: after every system's own, so the maps stand as they will be played

function frame(t) {
  requestAnimationFrame(frame);   // first, so an error below costs one frame, never the game (core/registry.js guarded)
  if (G.paused) { pace.rested(t); speed.rest(); tick(t); return; }
  if (!pace.ask(t)) return;   // 308: this refresh is not drawn
  const from = performance.now();
  tick(t);
  speed.note(t, performance.now() - from);   // 365
}
function tick(t) {
  const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
  last = t;
  if (!G.paused) { if (!arriving()) runUpdaters(dt); }   // 312: the world waits until its map is painted
  else G.shake = null;   // v296: the shake's timer runs in an updater, so under a dialog it would never end
  if (G.paused && !stale) return;
  if (!arrive(step() >= HALF ? 24 : 11)) { stale = true; dimmer(ctx, dt); return; }   // 312: ms of painting in a frame that draws nothing else
  stale = false;
  draw(ctx);
  if (clearing(ctx, dt)) stale = true;
}

ambienceFrom(() => ambienceScene(ambienceContext()));   // 372

function start(data) {
  preloadSheets(SHEET_FILES, SHEETS_LATE);   // v297: every sheet on its way during the title screen, none arriving mid-play
  const hot = data?.S?.day;
  G.S = hot ? merge(data.S) : load();
  buildHotbar();
  initInput(canvas);
  initDebug();
  initSound();
  initSaveFile();
  try { window.claude?.hot?.snapshot?.(() => ({ S: G.S })); } catch (e) { /* not in a viewer */ }
  if (hot) closeTitle();   // boot.js shows the title before the game loads; a live reload goes straight back to the farm
  if (hot) play(); else openTitle(play);   // v271 (89b): the title screen first, unless a live reload carries a farm
}
// The farm chosen (G.S set): load it and start the clock.
let running = false;
function play() {
  G.paused = false;
  emit('game:reset'); emit('game:loaded');
  changed();
  if (!running) { running = true; requestAnimationFrame(frame); }
}

window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
