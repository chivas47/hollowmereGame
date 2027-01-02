# Hollowmere Farm: game design

## Pitch

You take over the overgrown Hollowmere plot. Farm through the seasons, fish and forage in the Ashgrove Wilds, mine the Hollow for ore, and earn the trust of four neighbours. Original setting, characters and art; inspired by the genre, copying nothing.

## Core loop

1. Morning: wake at 6:00 with full energy and health. Sprinklers water their tiles.
2. Day: till, plant, water; forage, fish or mine; tend animals; fill machines; talk to and gift neighbours; take requests from the village quest board.
3. Ship crops, forage, fish, animal products and artisan goods in the bin (ore and stone are kept). v236: the bin opens a picker; ship what you choose, or Ship all.
4. Night: sleep in the farmhouse. Watered crops grow, the bin pays out, petted animals produce, machines work.
5. Spend gold and materials at the town's shops (v46: the general store, the smithy and Bram's carpentry), the crafting menu, the barn and festival stalls.

## Time

- A day runs 6:00 to 2:00. Each 10 game minutes takes 5 real seconds (about 10 real minutes per day).
- 28-day seasons: Spring, Summer, Autumn, Winter. Crops not in the new season wither.
- Passing out at 2:00 (3:00 with street lamps): wake with 60% energy.

## Animals with character and the livestock show (roadmap 146)

Each coop and barn animal has a temperament from its kind and name (data/temperament.js; nothing saved). Behaviour only (Nuno): no effect on products, and friendship still caps at Stardew's 1,000, so quality and deluxe chances keep Stardew's scale. Stardew's animals have no temperament.

| Temperament | Pet gives (Stardew 15) | Moves |
|---|---|---|
| Friendly | 20 until 2 hearts, then 15 | comes toward you on its ground |
| Shy | 10 until 2 hearts, then 15 | keeps away from you until 2 hearts; pauses a little longer |
| Greedy | 15 | half the usual pause, always on the move |
| Lazy | 15 | two and a half times the usual pause |

The Grange Fair's livestock class: one animal a year, scored 1 point per 10 friendship (up to 100), +10 if petted today, +5 friendly or -5 shy. 95+ Best in show 500g, 75+ Blue ribbon 250g, 50+ Red ribbon 100g, else 25g (half the display's prizes: one animal, not nine items). No Stardew counterpart (its fair has no livestock class). The balance bot shows its best animal after its display.

147: the day after a showing, Tamsin talks of it at every rank; everyone else talks of a Best in show, and of a Blue ribbon on a quiet day (as a museum gift). On a day with nothing more pressing, Tamsin, Pip and Kit mention one of your coop or barn animals by name about one day in five, in a line for its temperament (data/temperament.js ANIMAL_TALK). 148: a Best in show counts toward the Festival champion title (143) as a festival top prize does, one win a day at most.

## Special orders that leave a mark (roadmap 145)

The first completion of each special order (data/orders.js `mark`) leaves one lasting thing besides its gold, which stays on Stardew's scale (1,200g to 2,500g). A repeat pays only. Stardew's town special orders often unlock something lasting besides their gold; ours each leave one thing, at no cost.

| Order | Asker | Leaves |
|---|---|---|
| Fish for the pier supper | Odile | Oven fish on the Lantern's menu (200g, twice its sell price) |
| Eggs for the kitchen | Hob | Farm omelette on the Lantern's menu (250g) |
| Herbs for the clinic | Maren | the brook soup recipe |
| Vegetables for the school | Pell | the garden medley recipe |
| Honey for the market | Ines | Straw bee skep (keepsake) |
| Hardwood for the bridge | Bram | Hardwood bench (keepsake) |
| Iron for the forge | Corvin | Iron weathervane (keepsake) |
| Stones for the survey | Tavi | Survey map (keepsake) |
| Fruit for a still life | Esme | Still life (keepsake) |
| Gel for the hull | Rook | Model boat (keepsake) |

Five orders done (any, counted since v61) is the milestone The valley's right hand (roadmap 143).

## The history behind the artifacts (roadmap 144)

Each museum artifact has a line of its story (data/history.js LORE), shown in the Journal's Museum tab once donated. The fifteen fall into four eras; the donation that completes one plays Aldous's scene at the museum and adds the era's page to the Journal. An era already complete on an older farm plays on the next museum visit, one a visit. No gold, items or energy, so no Stardew counterpart by number.

| Era | Artifacts | What it tells |
|---|---|---|
| Before people | coil fossil, fern fossil, horned skull, elder egg | sea, swamp, marsh; water cut the Hollow, a cave older than people (Hale was right) |
| The first people | flint point, clay sherd, bone whistle, straw doll | settlers on the mere's edge; the harvest dolls the village still makes |
| The drowned harbour | sea glass, marsh coin, barnacled anchor, bronze bell | the mere was a harbour until a flood silted the river shut |
| The sun shrine | tarnished spoon, rune tablet, sun mask | the first people dug the upper Hollow into a sun shrine (Aldous was right); Hale and Aldous make peace |

## The valley remembers (roadmap 143)

What you have done stays in the save (`G.S.valley.got`, milestone to day) and the neighbours talk of it: the morning after as news, first in line before yesterday's other news; from a week on as a memory, about one day in six on a day with nothing more pressing (data/valley.js VALLEY). No Stardew counterpart by number (it keeps event flags and letters); the money milestones are our achievements' thresholds (Stardew's money achievements). Titles in the Journal give nothing (137j).

| Milestone | Reached when | Title |
|---|---|---|
| A guardian beaten (nine) | it has fallen once (G.S.slain) | Bane of the ... |
| Landholder | 250,000g earned | Landholder |
| Gold in the soil | 1,000,000g earned | Gold in the soil |
| Friend of the museum | half the museum donated | Friend of the museum |
| Keeper of the valley's past | all of it donated | Keeper of the valley's past |
| Champion | 3 festival top prizes (counted from this version on) | Festival champion |
| Married | a spouse (no news: the wedding already is; your spouse never gossips about it) | Married in the valley |
| A family | a child | A family on the farm |
| The old wing restored | every room, not by the company | Restorer of the old wing |
| The old wing sold | the company did it (neighbours are sorry) | Sold the old wing |
| A master | any skill at level 10 | Master of a craft |

From year two (day 113) an old wing with no bundle done is noticed by Aurel, Bram, Hester, Wilmot and Pell, one day in four each.

Aurel's statues: every guardian you beat is carved once, left in your kit the next morning (a decoration, never sold or crafted): the guardian itself in stone on a plinth with a brass plate, about three tiles tall on one tile, carved from its painting by tools/sprites/statues.py whenever the art is built.

## The day's recap (roadmap 142)

Stardew's end-of-day shipping summary by role, in our own words and layout. At 6 am, whether you slept, collapsed or stayed up, a **Yesterday** page comes before the morning summary: what went into the shipping bin, grouped by the Bag's kinds (crops and fruit, forage, fish, animal goods, artisan goods, food, minerals, materials, other), each stack with its icon, count, quality and gold, each kind's subtotal and the total paid overnight; then **Your day**: skill levels gained, fish caught, creatures defeated, neighbours talked with, and gold in the morning against the end of the day (before the shipping). A day with nothing shipped or done skips the page. A stack taken back out of the bin leaves the list. Saved as `binItems` (cleared each night) and `dayStart` (the morning's counts); a farm saved before 142 lists the gold already in its bin as one line. No prices or energy change.

## Sanity and the night (roadmap 138a)

Hollowmere's own rule (no Stardew counterpart; Nuno's numbers, docs/sketches/138-sanity.md). **A normal day never touches it**: nothing drains before 2 am unless you are badly hurt, and the meter is hidden until the first night you stay up past 2 am, when the Lamplighter explains it (cutscene *The long night*).

| Rule | Value (data/sanity.js) |
|---|---|
| Drain after 2 am | 15 an hour in the dark; 10 in light (houses, the greenhouse, the village and town with the street lamps) |
| Drain while hurt | 2 an hour at any hour, health under half (Nuno: 5 was too harsh) |
| Seen falling | while it drains (hurt, or up after 2 am), the screen's edges pulse darker every 2.4 s, up to 0.5, at any level and on top of the stage's darkening |
| Seen low | the colour goes out of the world as it falls: none at 100, a quarter of the way to grey at 70, three quarters at 0 (the HUD keeps its colour) |
| Sleep before 2 am | back to 100 |
| Sleep after 2 am | at least 70 |
| Still up at 6 am | the new day starts around you (crops grow, the bin pays); you stay where you are (home if in a cave, the mine or a run); no energy or health back; Sleepless |
| Sleepless | the night drain doubles; nothing but sleep raises sanity past 50. So a second night always ends in a collapse before dawn (zero by 3:40 am in the dark, 4:30 am in light) |
| Collapse at zero | home, 50% energy, sanity 60, no gold lost (first time: cutscene *The dark closes in*) |
| Stages | Steady 60+, Uneasy 35+, Shaken 15+, Breaking under 15 |
| Restores (138d) | the Lamplighter's broth 15 a bowl (the only dish that does: Nuno, a very specific one); the day's first hello to a neighbour at 4 hearts or more 5, once a day each; patting the pet 5, once a day; being at a festival while it is open (the village or the maze) all of it, once a day. While sleepless none of these lift it past 50 |
| Teaching (138e) | the first time you reach Shaken (under 35) a tip card, *Your mind is slipping*, with the arrow toward the farmhouse door; the Journal's Hints tab ends with a Sanity page once the Lamplighter has shown the meter (where you stand, what drains and restores it, the stages, the Shadows setting) |
| Two-player (138e) | farmer two has their own sanity (G.S.partner.sanity), drained where they stand while they play and restored by what they do (their broth, their hellos, their pats, their festival); their meter shows under yours. Either farmer at zero ends the night for both, and both wake to the same morning (collapse, late or rested). 138g: each farmer sees their own visions and shadows, from their own sanity, in their own half of the split screen; only they can strike theirs, and a touch hurts only them |
| Uneasy (138b) | the screen's edges darken toward violet (35% at the corners, breathing slowly); a whisper every 16 to 30 s; a faceless figure at the edge of sight every 18 to 36 s, gone when you come within 72 px or after 4 s |
| Shaken (138b) | edges 55%; whispers every 9 to 18 s; phantoms, at most one at once, a new one every 14 to 26 s: forage of the season (outdoors only) gone as you reach it, or a figure standing 4 to 9 tiles off, gone within 52 px; footsteps behind you when you stop (3 in 10 stops, 2 to 4 steps), that stop when you move |
| Breaking (138b) | edges 72%; whispers every 5 to 11 s; at most two phantoms, every 8 to 16 s (and the shadows that attack, below) |

The 2 am faint is gone. The balance bot always goes to bed, so its run is unchanged. Visions (138b) are never saved and never touch the farm: a new map, a cutscene or recovering clears them.

**Shadows (138c).** They come only in the dark (never at home, in the greenhouse or under the street lamps), appear 6 to 9 tiles off, pass through walls (smoke) and fade in 0.6 s when you recover past their stage or reach light. They drop nothing. A sword blow in reach hits them, and since 138d so do the weapon specials (the staff's sweep, the dagger's stabs, the club's slam).

| Kind | When | What it does (data/sanity.js SHADOWS) |
|---|---|---|
| Watcher | Shaken or worse; at most one, every 20 to 40 s | stands and stares; gone when you come within 44 px, swing at it, or after 30 s. Harmless |
| Creeper | Breaking; up to two, every 10 to 20 s | drifts toward you at 14 px/s; a touch takes 8 HP and 5 sanity; 6 HP (two blows of the old blade) |
| Lunger | Breaking under 8 sanity; 4 in 10 new ones | creeps in to 72 px, waits 2 to 3.5 s, its eyes open for 0.6 s (the tell), then springs at 150 px/s for 0.35 s; a hit takes 15 HP; 9 HP (three blows) |

Striking a creeper or lunger down gives back 10 sanity. The Shadows setting on the menu's Farms page: Gentle (the default; Breaking shadows come half as often and every shadow's harm, HP and sanity, is halved), Full, or Off (none; the meter, visions and collapse still work). The difficulty setting scales their harm and toughness as it does other creatures'. Saved as `G.S.shadows`; old saves start on Gentle.

## The menu (v273, roadmap 90b)

Esc or the Menu button opens a wooden board of picture tiles (pixel icons in render/menuIcons.js), each opening a parchment page with a ribbon title (ui/menu.js). Nuno's choices: a hub of tiles, each a small page; wood and parchment.

| Tile | Page |
|---|---|
| Sound | Sound and Music switches; Master, Music, Ambience, Effects and Interface volumes (v342); footsteps |
| Display | HUD size, text size, contrast, layout (v322, wide screens), HUD mode, objective, prompts, tips |
| Effects | Particles, shake, hit-stop, motion speed |
| Controls | Keys (rebind by clicking), the controller's buttons |
| Farms | The Farms dialog (three slots), New farm |
| Saves | Export, import, back to this morning |
| Birthday | Your birthday |
| Help | Getting started; debug tools where allowed |

v274 (90c): every dialog (the Bag, Crafting, the Journal, shops, talking, the new game screen and the rest) wears the same board, ribbon title and parchment page; the dialogs' text colours flip to ink through the palette variables, so their contents are unchanged. Resume and Undo sit at the foot. Esc or B on a page goes back to the tiles; on the tiles it closes the menu. Before a farm is loaded (the title screen) only Sound, Display, Effects, Controls and Help show. Notices that arrive while it is open sit under its title.

## The new game screen (roadmap 180a)

Opened by New farm. A large preview of your farmer beside five tabs; what you type survives a tab change.

| Part | What it does |
|---|---|
| Preview | The farmer at 4x to 10x (zoom buttons), turned to the front, either side or the back, standing or walking. |
| Randomise | A random skin, hair colour and style, clothes and shoes; a beard one time in three, glasses one in five; eyes and a colour, brows most times, a nose or mouth half the time, a face shape one in three, each mark one in eight; a second hair colour one in five; a body type one in two; a jacket one in four and a garment on the legs one in four; a shirt pattern one in five, trousers and jacket patterns one in eight; earrings one in four, a necklace one in six; never a hat. Names, pet and farm are kept. |
| Look | 180d: body (average, slim, broad, round, tall, petite; clothes, the satchel and sleeves follow it, a tall or petite head sits a pixel higher or lower), skin (10), hair colour (14), hair style (13: short, long, bun, ponytail, curly, cropped, balding, wavy, coily, braids, locs, bob, buzz cut), a second hair colour as highlights, roots, tips (180j: each strand's end, feathered along a straight edge, never over the face) or two-tone (from the same 14), facial hair (6: full beard, moustache, goatee, stubble, sideburns, chinstrap), glasses (180e3: none, round, square, sunglasses, a monocle), earrings (studs, drops, hoops), a necklace (chain, pendant, beads) and the jewellery's colour (8: gold, silver, rose gold, copper, jade, ruby, sapphire, pearl). Glasses and jewellery change for free in the bag's wardrobe. |
| Face | 180b: eyes (round, bright, narrow, wide, lashes) and their colour (9), brows (4, in the hair's colour or one of 6), nose (3), mouth (3), face shape (oval, square jaw, full cheeks), and any of freckles, a mole, a scar, a birthmark, a tattoo. None of them is set on a neighbour, so neighbours look as they did. |
| Clothes | Shirt (12), trousers (8), shoes (6); 180e1: on the legs (trousers, dress, overalls, skirt, shorts), over the shirt (nothing, cardigan, long coat, apron, waistcoat) and the jacket's colour (14); 180e2: a pattern (plain, stripes, check, dots) for the shirt, the trousers and the jacket. A worn piece from the wardrobe replaces these. You start bare-headed and own the straw hat (Wardrobe tab of the bag). |
| You | Your name, the farm's name, a favourite thing. |
| Pet | Cat, dog or turtle, its look and name. |
| Farm | The layout and the difficulty. |

180i, Esme's mirror (data/salon.js, systems/salon.js): a mirror on the studio wall of Esme's cottage, used while she is home. The new game screen's Look and Face tabs open on your own look: hair, colours, face, glasses and jewellery and build. Keep the change for 500g a visit, everything at once (Stardew's shrine of illusions charges 500g a change), or leave as you came for nothing. Two hairstyles are locked (Nuno: only new looks lock): pigtails and swept, opened by a style card from a festival stall (G.S.looksOwned). The new game screen and Randomise leave them out; at the mirror they show greyed until you hold the card. Festival looks, 1,000g each and bought once (Stardew's egg festival sells its straw hat for 1,000g): the pigtails card at the Blossom Show, the swept card at the Grange Fair, the ribbon dress (trousers slot) and the wool beret at the Ribbon Dance, the lantern hat on Maze Night, the Frostlight coat (jacket) at the Frostlight Market. The clothes are found pieces, never sewn, and take dye like any other.

## The title screen (v271, roadmap 89b)

Shown every time the game opens (Nuno), before any farm is loaded, over a living valley (render/title.js; 436: painted from the game's own house, trees, field and ground): the farm at dawn, the sun rising, clouds and birds drifting, smoke from the farmhouse, in the season of the farm last played (spring blossom, summer fireflies, autumn leaves, winter snow). Its buttons (ui/title.js):

| Button | What it does |
|---|---|
| Continue | Shown when the slot last played holds a farm (its name, date and gold); plays it. |
| New farm | Starts a farm in the first empty slot and opens the new game screen; it never overwrites a farm. With all three slots in use it asks which farm to replace, then replaces it at once. |
| Farms | The three slots: play a farm, or start one in an empty slot. |
| Settings and controls | The menu, with only what applies before a farm is loaded (sound, display, keys; not Undo, Farms, saves, New farm or debug). |

Esc or a controller's B opens the same settings. A live reload in a viewer that carries a farm skips the title.

## The guided first day (v308, roadmap 100)

Right after the opening a new farm gets a guide (data/guide.js): one step at a time, a few words at the top of the field with the key to press, an arrow on the spot and a pulse on the slot to pick. Steps: the field (v310: one looping step that names the next action each moment: till, plant, water, switch seeds when a type runs out, refill the can; the tool to take first, then the key; the arrow on a tile that fits; the first seed one tile at a time, then the tool in hand first; a count of seeds planted; ends when every seed that grows this season is in and watered, at most 9), walk west to the village, say hello, Fenn's (136d: the way to town, then its door, then its counter; before 9:00 the line says when it opens; done when the counter's dialog opens, passed over once Fenn's is shut for the day; Nuno, after 136c measured a farmer who follows only the arrows first reaching town on day six), and from 6 pm go to bed. A finished field and the first hello each get a line and a chime. Each moves on as soon as it is done (a step already done is passed over); day two ends it. Off its map a step says to head back to the farm. Skip ends it; old farms load with it off. While it shows, the corner goal is hidden. Pays nothing.

## The first day, measured (roadmap 136c)

`node tools/firstday.mjs` plays new farms on the new-game layout as a new farmer: the guided first day's arrow, then the corner goal, plus the chores the game teaches (water the dry, harvest the ripe, ship before bed, more seeds when they run out). Every move is a real path over the tiles at walking speed (62 px a second), and every tool use takes its swing plus 1.4 seconds of a new player's pause, all on the real clock (5 seconds a 10 minutes). The pause comes from Stardew's first morning: a new player has 15 parsnips in by about 8:00, some 1.7 seconds an action. The curious farmer also walks on to town on the first morning, as Stardew's new players find the shop; the strict one goes only where the screen points. tests/firstday.test.mjs holds the targets, Stardew's first days scaled to ours:

| Target (Stardew) | Curious | Strict |
|---|---|---|
| Field planted and watered by 8:00 (15 parsnips by about 8:00) | 07:37, latest 07:39 | the same |
| A hello on the first morning | 07:55 | the same |
| First thing bought on day one, before noon (the general store opens at 9:00; most new players shop that morning) | day one, 09:27 | day one, 09:27 (136d: the guide's step to Fenn's; before it, day six) |
| First crop shipped by day five, paid by the morning of day six (parsnips: 4 days) | shipped day four, paid day five | the same |
| 40% to 85% of the energy left after day one (planting and clearing take some 60 to 100 of 270) | 180 of 270 | 176 (before 136d: 234) |

## Arrows for the first week (v312, roadmap 104)

After the guided first day, the first week's goal in the corner gets an arrow (data/firstweek.js aim): on the goal's map at the thing to do (the nearest dry seed, a neighbour who is out, forage, the bin, the cave mouth), elsewhere at the exit starting the shortest way there (systems/wayfind.js, by fewest map changes). Off screen, a chevron at the view's edge points toward it. Say hello (v313) keeps to one neighbour: the nearest out where you are (else one out in the village, then the town), followed to another map by the way there, chosen again only when they go indoors; it points at them on any map. Hidden with the Objective setting off.

## First-time tips (v311, roadmap 103)

440: a tip that waits its turn is checked again before it shows (`still` in data/tips.js, else its `when`); one that is no longer news goes unsaid and can come at the next such moment. On a computer its card moves to the foot of the field while it would lie over your farmer or the words for Use.

The first time something new happens a card explains it in a line or two (data/tips.js), once per farm: a geode (who cracks it, the price, the hours; in town before 4 pm with one, an arrow at the Anvil), the first food (its energy and how to eat it), energy at 60% and 15%, the first crop (an arrow at the shipping bin), wood or stone (Craft), ore (furnace, bars), an artifact (the museum), 10 pm, health under half, rain, and crops that will die in the next 4 days when the season turns. v314: the quest board (in the village from day 2 with requests up, not during the guide; arrow at the board), the first bar (what bars buy at the Anvil, numbers from data/upgrades.js), and a first upgrade you can afford (in town before 4 pm with the bars and gold; arrow at the Anvil). While a tip's arrow shows, the first week's goal arrow waits. v316: Eat something (energy under 30% with food: names the most filling one; the Bag button, then the food, then Eat pulse in turn) and Sell before bed (after 5 pm with crops and an empty bin; the arrow shows the way to the bin from any map; the first-crop card's too). v315: the furnace in the kit (how to set it down), set down (Put in, then Collect; an arrow at yours), and 5 ore with no coal (where coal comes from). One card at a time, 18 seconds or Got it; hidden while a dialog or cutscene is up. "New" means it came into the bag just now, never a stack you had. The journal's Hints tab (v101) stays for anything the cards did not cover.

v319 (roadmap 111): farms past their first week (core/stage.js) never meet teaching added after they were saved. Each tip has a generation (`since`: 1 for v311, 2 for v314, 3 for v315, 4 for v316) and the save remembers the newest it was offered (`tipsGen`); on load a settled farm counts newer tips as seen, while a farm still in its first week meets them. The guided first day is off for any farm that has played its opening, decided after the older save steps (a Year-two farm from before v122 replayed it before).

## New game (v21)

A new farm starts on a screen that asks for the farmer's name, the farm's name (shown as "<name> Farm"), a favourite thing, colours for skin, hair, shirt and trousers, a hair style (short, long, bun, ponytail, curly, cropped or balding; v222), a beard (none, full, moustache or goatee), glasses, and a starting pet: cat, dog or turtle. The pet is saved with the profile and moves in when pets arrive (roadmap item 8). Neighbours at 2 hearts or more have a line that uses the name and the favourite thing. Old saves get the default profile: Farmer of Hollowmere Farm, the original look. 180g (data/persona.js): the You tab also picks pronouns (they, she or he; old saves they), up to two of ten traits, one of six backgrounds and a favourite colour, season, flower and hobby. Flavour only: a neighbour with nothing more pressing mentions one of them one day in eight, half of them greet your favourite season on its first day, overheard gossip about you uses your pronouns, traits and background, and the wedding news calls you their partner, wife or husband. A background's gift is worth about 150g at Stardew's shop prices (Stardew has no backgrounds; Nuno set the size): 6 turnip seeds, 30 bait, 2 copper ore, a hearth bread, 15 wood or 150g, given once on the first morning.

## Difficulty (roadmap 139)

Picked on the new game screen (Easy, Normal or Hard; Normal by default) and changed any time from the menu's Farms page; saved per farm (G.S.difficulty), older saves load as Normal. It scales combat only, at the moment of each hit (systems/difficulty.js). A change in the menu counts from the next mine floor or area (Nuno's decision: no switching mid-fight); until then the menu says which level is still in force. Stardew has no counterpart; the steps sit either side of the challenge brazier's x1.25.

| Difficulty | Creatures' blows on you (and their poison) | Creatures' health |
|---|---|---|
| Easy | x0.5 | x0.75 |
| Normal | x1 | x1 |
| Hard | x1.5 | x1.5 |

Lava, vents, tremors, spikes and other hazards are not scaled. The balance bot plays Normal, so the balance report does not move.

## Farm layouts (v22)

Chosen on the new game screen. The top of the farm (house, path, bin, well, workbench, stall, greenhouse plot) and the coop and barn plots with their yards are the same on every layout.

v320 (roadmap 112a): a layout can be larger than the screen (`size` in data/layouts.js; the camera follows you, as in the village). The top of the farm stays where it is; the road east to the wilds, the path south to the forest and the corner trees follow the farm's edges, and the wilds and the forest set you down one tile inside them. Every layout so far is 24 x 16; the first larger one is roadmap 112b.

v339 (roadmap 118a): the new game screen starts on Wide acres (64 x 48, `NEW_FARM_LAYOUT` in data/layouts.js) and lists it first; the other layouts are one click away. A save with no layout field is still the open field, so no old farm changes.

| Layout | Stardew role | Land | Perk |
|---|---|---|---|
| Open field | Standard | All grass | Most room to farm |
| River farm | Riverland | A stream and two pools (32 water tiles) | Fish and refill at home |
| Woodland farm | Forest | Old trees on the west edge | 6 more alders at start, 2 forage a day in the wood, up to 4 large stumps regrow each season |
| Hill quarry | Hill-top | 6 x 5 quarry floor | Up to 3 rocks a night, at most 10: stone 60%, copper 30%, iron 10% |
| Wild farm | Wilderness | A few extra trees | 2 to 4 first-floor slimes after 8 pm (once a night, while you are on the farm) |
| Four corners | Four Corners | Small pond, small quarry, a few trees | Fishing, 1 rock a night (cap 4), 2 stumps regrow each season |
| Beach farm | Beach | Sand and a strip of sea on the east | Sea fishing (337: the same fish as Saltreach Beach); a supply crate washes up on 60% of mornings (cap 3): wood, stone, copper, iron, fiber or hardwood |
| Meadow farm | Meadowlands | All grass | Starts with the coop built, 2 hens and 14 feed |
| Wide acres (v321) | Standard, large | 64 x 48 (eight times the open field; Stardew's Standard Farm is about twice it): the same homestead corner, two ponds (54 water tiles), six groves and six boulders on the wild land | Room: about ten times the open field's grass. Starts with six times the clutter (366 pieces against 61, besides the yard grass) |

v340 (roadmap 118b): every layout has a big version, 64 x 48 like Wide acres (`big` in data/layouts.js, `farmPlan(id, big)`), used by every farm started from v340 (`G.S.bigFarm`, set by startLayout). The small layout's own land stays where it was and the big land is added around it; a farm saved before v340 grew to it in v341 (roadmap 118c: save step 11 sets `bigFarm` and `grownFrom`; on load systems/clearing.js scatters five times the new-farm clutter on the new land only, x 23 and beyond or y 15 and beyond, and a notice says so). Every big layout starts with six times the clutter, and every open tile can be walked to from the door (tests/big-layouts.test.mjs).

| Big layout | Land added | Perk at the big size |
|---|---|---|
| Open field | Two groves in the far corners, three boulders | Most room to farm |
| River farm | The stream runs on south, bends east and leaves by the south edge; a brook from the east (a ford across it) and a pool | Fish and refill at home |
| Woodland farm | The wood runs the whole west side; a second stand in the north-east, a grove | 12 more alders at start, 4 forage a day in the wood (x 1 to 8), up to 8 stumps regrow each season |
| Hill quarry | A 16 x 13 quarry in the east ringed by boulders, a grove | Up to 6 rocks a night, at most 24 |
| Wild farm | Brush along the west, east and south edges, three thickets | 4 to 8 slimes after 8 pm |
| Four corners | Old wood in the north-east, a 13 x 13 quarry in the south-west, a pond in the south-east | 3 rocks a night (cap 10), 4 stumps regrow each season |
| Beach farm | A strand and the sea down the whole east side | Crates on 60% of mornings, cap 5 |
| Meadow farm | Two groves, two boulders | Starts with the coop, 2 hens and 14 feed |

Fainting on the farm (wild farm) wakes you on the doorstep and costs gold as in the mine.

## Pets and horse (v23)

| Pet care | Friendship (max 1000, 5 hearts) | Stardew |
|---|---|---|
| Pat once a day | +12 | Same |
| A night with the water bowl filled (watering can, 1 water) | +6 | Same |
| At 800 or more | 20% of mornings a gift: a forage item of the season, fiber or stone | Pets bring gifts at high friendship (1.6) |

Pet hats: 4 at the seed stall, 1000g each (Stardew's hat shop prices), cosmetic.

Stable: 10,000g, 100 wood, 25 iron ore (Stardew: 10,000g, 100 hardwood, 5 iron bars; wood stands in for hardwood, which stays rare until new areas). Built overnight by the well with a horse. Riding speed 1.6 x walking. The horse follows you outdoors, waits outside the mine and greenhouse, is back at the stable each morning, and comes when you press H.

## The farmhouse (v24)

The farm door leads inside; the bed ends the day and you wake beside it. Rooms come with the house upgrades: the extended farmhouse adds a kitchen, the hillside manor a nursery, the manor with cellar (100,000g) a cellar of casks. Kitchen, nursery and cellar are furnished but do nothing yet (cooking, children and ageing come with roadmap items 16, 24 and 12).

The catalogue lectern sells 30 pieces of furniture, 12 wallpapers and 12 floorings (Stardew's furniture shop prices: chairs 300 to 750, tables 750 to 1,500, rugs 1,000 to 1,500, a tall clock 2,000; patterns 100g each). Furniture goes to the kit (slot 7) and is placed on the floor; face it to pick it up. R (or Turn in its dialog) turns a piece you placed (v99): chairs, armchairs and sofas four ways, the long rug a quarter turn, lopsided pieces mirrored; symmetrical pieces do not change. U or Ctrl+Z undoes the day's last place, pick-up or turn (20 steps). Rugs can be walked over. Doorways stay clear. The full catalogue (30,000g, as in Stardew) makes everything in it free.

v331 (roadmap 114): rooms that feel lived in. 74 pieces in seven room sets (cottage parlour, kitchen, bedroom, study, seaside, woodland, workroom), the catalogue showing one set at a time with how many of it you have. 40 are new, on thirteen new shapes: bed, wardrobe, stove, plate hutch, crates, bench, shelf, candles, vase, rocking chair, piano, fishbowl and lantern (Stardew's prices by kind: beds 2,000 to 2,500, wardrobes and hutches 1,200 to 1,800, decorations 350 to 900, pianos 2,500 and 3,000). 16 are collector's pieces: four at a time in the catalogue's This week tab, changing every 7 days and dealt in four-week rounds, so each comes round once a round; once you own one you can buy it again any time. The full catalogue does not make them free. The catalogue counts your collection (every piece ever bought) and says when a set is complete. Old farms start their collection with the furniture they already have (save step 9).

Neighbours notice your home (roadmap 137a, data/homeTalk.js, systems/homeTalk.js; no Stardew counterpart, and no numbers: nothing pays or costs). Only people who have been inside talk about the rooms.

| Who | When | What they say |
|---|---|---|
| Spouse or roommate | the day's first talk, the day after you place furniture in the farmhouse | the newest piece, by name |
| Spouse or roommate | otherwise about one day in three (seeded by the day, the same all day), not while you have just heard it (460) | their own line for the house's tier |
| The dinner's closest friend | your birthday dinner (v174) | a line for the house's tier, in the dinner message |
| Bram | the day after a renovation or a farmhouse upgrade | the work he did, by name; others mention it as news (half of them on a day, as other news) |
| Juno | the day after a furniture set is complete | the last parcel; others mention it as news |

The house's tier: one point per piece of furniture standing in the farmhouse (not the shed or attic), 2 per renovation, 2 when the wallpaper or floor is not the starting one. Bare under 6, cosy from 6, fine from 20.

The Gallery (roadmap 137b): pieces that hang on a wall (data/furniture.js `wall: true`), Stardew's wall decorations by role (paintings, wall clocks, shelves, 300 to 1,000g). Placed from the kit facing a wall from the floor, on a wall's lowest row (systems/placeables.js onWall): not over a farmhouse window, the phone or the attic ladder; in the farmhouse, shed and attic. The wall stays solid. A renovation that opens their wall returns them to the kit.

| Piece | Price | Stock |
|---|---|---|
| Meadow painting, Harbour painting | 800g | always |
| Valley map | 900g | always |
| Wall clock | 1,000g | always |
| Plate rack | 600g | always |
| Small portrait | 500g | always |
| Pressed flowers | 400g | always |
| Drying herbs | 300g | always |
| Night sky painting, Gilded mirror | 1,000g | collector's (weekly) |

Renovations at Bram's Carpentry: open-plan living room (10,000g, removes the bed corner's wall), a reading nook (5,000g, a bay in the north wall) the corner room (v170, 20,000g, Stardew's corner room: a 4 by 3 room through the living room's west wall) and the south room (v171, 30,000g, Stardew's southern room: a 5 by 3 room through the south wall, east of the front door). The attic (v172, 60,000g, no Stardew room: priced between its southern room and dining room) adds a ladder on the bed corner's north wall up to a 16 by 7 loft for furniture and chests. The dining room (v173, 150,000g, Stardew's dining room) needs the kitchen: a 6 by 6 room through the kitchen's east wall with a table for eight. The farmhouse map is 31 by 19 since v173 (24 by 19 in v171); the camera follows you into the south room.

Birthday dinner (v174, Nuno's design; Stardew has no player birthday): set your birthday in the Menu (any day but a festival). With the dining room, on that evening 18:00 to 21:00 your three closest friends at 4+ hearts sit at the table; being in the farmhouse during it gives each +100 friendship and their first liked gift, once a year.

## Clothing (v25)

Tailoring as in Stardew: at the sewing machine one cloth plus one item makes the piece that item belongs to. Cloth is woven there from 5 fiber (Stardew weaves cloth from wool; sheep come with roadmap item 13). Cloth is a material: kept, never shipped.

| Slot | Pieces (item that makes it) |
|---|---|
| Shirts | Linen shirt (cloth), berry smock (sunberry), harvest jumper (pumpkin), fern-green shirt (wild leek), sailor shirt (carp), frost knit (ice moss), rose blouse (rosehip), honey vest (melon), wisp-silk shirt (wisp silk). 249: each its own cut; dye and pattern leave the trims |
| Jacket (180e1, worn over the shirt and the legs) | Wool cardigan (wool; v224, worn open over your own shirt; a shirt before 180e1), down coat (duck feather), work apron (potato), plum waistcoat (plum). 251: each its own cut; an apron and a waistcoat show the shirt's sleeves; dye and pattern leave the Frostlight coat's fur |
| Trousers | Canvas (wood), blue work (cucumber), moss (wild thyme), rust (iron ore), cream (egg); 180e1, in their place: kale overalls (kale), cream sundress (goat milk; colours the shirt too, as one piece), hazel skirt (wild hazelnut), corn shorts (sweet corn); ribbon dress (Ribbon Dance only). 252: a drawing each, the five trousers sharing one; a shirt hangs over trousers and tucks into the rest; a dress bares the arms; dye leaves the ribbon |
| Hats | Straw hat (you start with it), red cap (radish), Hollow beanie (Hollow cap), sorrel garland (wood sorrel), gel top hat (slime gel), bucket hat (snap pea), ranger hat (hardwood), angler hat (trout). 253: every hat has a drawing of its own, the found ones included; the lantern, horns, plume, lamp and flowers keep their colours |
| Shoes (defense) | Rope sandals 1 (fiber), work boots 2 (copper ore), field boots 3 (stone), iron-toe boots 4 (storm cell). Each pair has its own drawing on the feet (265) |
| Accessory (v225, one at a time) | Beet scarf (beet), ember scarf (pepper), frost scarf (frostkale), canvas satchel (wheat), angler's satchel (pike) |

Defense: each point takes 1 off a hit, to a minimum of 1 (Stardew's boots give 1 to 4). Dye pots recolour a shirt, a jacket (180e1), trousers or an accessory (v225) with any crop, fruit or fish, used up. 180e2: they also put stripes, check or dots on a shirt, jacket or trousers (anything in the trousers slot, a dress included) for one cloth; plain again is free. The pattern is a shade darker over the cloth, or lighter on a dark one (Stardew has no patterns to scale from; one cloth, five fiber, keeps it a small cost). A mannequin wears a copy of your outfit. 180f: six saved outfits (every slot's piece, your glasses and jewellery), in the bag's Wardrobe tab and at any placed wardrobe (oak, painted, seaside): save what you have on, name it, wear it in one go, forget it. A piece no longer in the wardrobe leaves its slot as it is. Each season can have one of them, put on at its first morning (Stardew has no saved outfits; six follows a dresser and a few mannequins). Stations come from the farmhouse catalogue: sewing machine 2,500g, dye pots 1,000g, mannequin 2,000g (Stardew has no price for these: you use Emily's for free, so they are priced as mid-range furniture).

## Farm buildings: placing (v30)

Bram's Carpentry moves any building for free: back on the farm, choose the spot by facing where its top-left corner goes and pressing Use (Escape, or facing the old workbench, stops). The coop and barn take their yards and animals along; the stable takes the horse's spot. Buildings need open grass below the path (empty tilled soil is fine since v34; it is cleared), clear of crops, placed objects, debris and other buildings' yards. Grass tufts under a new building go.

| Building | Gold | Materials | Size | Effect | Stardew counterpart |
|---|---|---|---|---|---|
| Shed | 15,000 | 300 wood | 3 by 2 | A walk-in room (16 by 9 floor) for machines, decorations, mini bins and furniture | Shed: 15,000g, 300 wood |
| Mill | 2,500 | 150 wood, 50 stone, 4 cloth | 2 by 2 | Wheat becomes flour (50g), beets sugar (50g), overnight | Mill: same |
| Clock tower | 10,000,000 | none | 2 by 2 | Weeds, stones and twigs stop creeping onto the farm | Gold clock |

- Mini shipping bin (crafted, 30 wood and 1 copper bar): opens the same picker as the big bin from anywhere on the farm or in the shed. Stardew's is a quest reward with no recipe, so the price is ours.
- One shed per farm, and no big shed yet.

### Fish pond and slime pen (v31)

| Building | Gold | Materials | Size | Stardew counterpart |
|---|---|---|---|---|
| Fish pond | 5,000 | 200 stone, 10 fiber | 3 by 3 | Fish pond: 5,000g, 200 stone, 5 seaweed, 5 green algae (fiber for both) |
| Slime pen | 10,000 | 500 stone, 10 Hollow quartz, 1 iron bar | 4 by 3 | Slime hutch: 10,000g, 500 stone, 10 refined quartz, 1 iridium bar |

- Pond: one kind of fish. A new fish every 2 nights (sells under 50g), 3 (under 100g), 4 (under 200g) or 5; roe chance each night 15% plus 8% a fish. Roe sells for 30g plus half the fish (Stardew's), aged roe from the brine crock for twice that. When full, the pond asks for one of: 10 fiber, 25 stone or 3 coal; then 2 copper bars, 20 gel or 2 Hollow quartz; then 2 iron bars, a violet stone or a storm cell. Room 3, 5, 7, 10.
- Slime press (crafted, 25 coal, a violet stone, a storm cell; Stardew's slime egg-press with fire quartz and a battery swapped): 100 gel becomes a slime egg (1,000g) overnight. The incubator hatches it in 3 nights into the slime pen (room 20).
- Slime pen: fill the trough with the watering can (1 water). That night each slime leaves a slime ball 25% of the time; a ball holds 10 to 20 gel. 339: every slime shows, and moves about; its colour is only for looks. The trough is dry until filled.
- One fish pond and one slime pen per farm. You cannot fish in the pond. 343: the pond is round (looks only; it still takes 3 by 3 tiles), iced over in winter with its fish under the ice.

### Helpers, waystones and the farm cave (v32)

| Building | Gold | Materials | Size | Effect | Stardew counterpart |
|---|---|---|---|---|---|
| Helper hut | 20,000 | 200 stone, 100 fiber, 9 gleamfruit | 2 by 2 | Harvests ripe crops within 8 tiles each morning (not in winter), at full quality rolls; collect at the hut | Junimo hut (starfruit becomes gleamfruit) |
| Hollow waystone | 500,000 | 10 iron bars, 10 Hollow quartz | 1 by 2 | Warps you to the Hollow's entrance | Earth obelisk (iridium bars and earth crystals swapped) |
| Village waystone | 500,000 | 5 iron bars, 100 stone | 1 by 2 | Warps you to the village fountain | Water obelisk (iridium bars, clams and coral swapped) |
| Fortune statue (v169) | 1,000,000 | none | 1 by 2 | On a neighbour's birthday morning it holds something they love (the first of their loved gifts); Use takes it | Statue of Endless Fortune |

- Home charm (crafted: 1 hardwood, 1 honey, 20 fiber; Stardew's farm warp totem): use it from the kit anywhere to go home. Used up.
- Farm cave: opens once the farm has shipped 25,000g in all (Stardew's trigger; older saves count the gold they hold). The first visit offers fruit bats (up to 3 fruit of any tree, 60% each, every morning) or six mushroom logs (a Hollow cap each, 50%, every morning). The choice is for good. Stardew's mushroom cave grows several kinds; we have one. 304: the logs stand on the cave floor once chosen, one bearing for each mushroom in the crate.

## Materials from Bram (v29)

Wood 10g and stone 20g each at Bram's Carpentry, in tens and fifties (Stardew's carpenter prices). Coal stays 150g. Materials are never shipped, so buying them is a one-way cost.

## Smelting (v26)

Upgrades, buildings and recipes that took ore now take bars, at Stardew's 5 ore to a bar. The furnace (20 copper ore, 25 stone, Stardew's recipe) turns 5 copper or iron ore plus 1 coal into a copper bar (60g) or iron bar (120g). Coal (15g) comes from the charcoal kiln (10 wood each), from stone rocks in the Hollow (6% each) or from Bram at 150g (Stardew's blacksmith price). Bars and coal are materials: kept, never shipped.

## Artisan machines, part 2 (v27)

Stardew counterparts by role: keg (wine 3 x fruit, juice 2.25 x vegetable), mayonnaise machine, loom, oil maker, bee house, tapper, crystalarium, dehydrator, mushroom log and fish smoker. Ratios and night counts follow them; recipes swap hardwood and refined materials for wood, stone and bars at a similar effort. Gems: Hollow quartz 25g (2% of rocks), violet stone 100g (0.7%), Stardew's quartz and amethyst scale.

## Cutscenes (v240, roadmap 84)

Short scenes played on the map for important moments (Stardew plays its events the same way; the scenes are ours). Bars slide in, the camera moves on its own, neighbours walk and speak, a title card can mark the moment, and the clock stops. Use or a tap shows the rest of a line, then goes on; holding Use or Esc, or a finger on the screen, for a second skips the rest (Nuno: always skippable, even the first time). Each plays once; a scene ends with you back where you stood. Saves from before a scene's moment never see it (Nuno: old saves mark what they passed as seen; v244: a farm with farming XP has had its first harvest; v358: a farm past day 1 has seen the shop and the smithy, one that has been down the Hollow has seen it; v359: a building, an animal, a donation or a claimed slaying goal marks the carpentry, ranch, museum or lodge seen; v360: the old wing given to, a film watched, club coins or a desert trade mark the hall, picture house, casino or Oasis seen; v361: the cavern or vent opened, or the vent's floor 10 reached, marks those seen; v362: any floor of the Smoke Peak climbed marks it seen, floor 10 its summit; the first faint and 2 am still play once, since nothing saved says they happened). Notices that come during a scene wait for its end (v244). While a scene plays the world holds still: creatures, their shots, a floor's cave-in or rune clock, bombs and traps all wait, and nothing can hurt either farmer; for 1.5 s after it ends (HURT.grace) harm is still refused, so you get your bearings before the fight resumes.

| Scene | When | Where |
|---|---|---|
| The opening | A new farm, after the new game screen (v241; replaces v122's arrival pages) | The village's east road, then the farm; Bram. Ends at the farmhouse door, watched or skipped |
| The wedding | The morning of the wedding, three days after the proposal (v242; not for a roommate) | The village square: Bram leads it, your spouse beside you, nine neighbours round the fountain (one who is your spouse stands with you instead). v248: each candidate says their own vow (data/romance.js WEDDING_VOWS). 461: under an arch of flowers, both of you in wedding clothes (WEDDING_WEAR: theirs by person; yours a gown if you wear a dress or skirt, else a waistcoat) |
| The old wing restored | The last room of the old wing is done (v243): bundles, or bought from Ashgrove (a shorter scene of their own) | The town hall; Aurel, Bram and neighbours, then the coach stop |
| The pencil marks | The first morning from day 8 with a hope still open (209); a short visit the morning after one comes true | The farm with Tavi, then the town, the Dunes, the beach, the island and the Wilds, seen but not visited |
| Rook's old boat | The first time you look at the boat (209) | The pier; Rook says what the island is, then the list opens |
| The boat is mended | The day you repair it (209) | The pier; Rook |
| The first harvest | The first crop picked from soil, a pot or a giant crop (v244) | Wherever you stand; the narrator names the crop |
| Floor 100 | The first time you reach floor 100 of the Hollow (v244) | The mine; Nell's chalk mark, the end of the old maps |
| Meeting a boss | The first time you meet each of the ten guardians and the Sunless King (319). A farm that has beaten one before sees it the next time they meet | Its lair: what the room holds, it comes in, its name. About 10 seconds; the fight starts when it ends, watched or skipped |
| The greenhouse | The morning it is rebuilt (v244) | Its door, wherever it stands; Bram |
| The bridge is mended | The morning after the workroom is restored (v240) | The mountain path; Bram |
| Fenn's Provisions | The first time you walk in (v358) | The shop; Wren: seed by the season, crops go in the bin, her hours. Leaves you at the counter |
| The Anvil | The first time you walk in (v358) | The smithy; Corvin: five bars and gold for a better tool, ore from the Hollow, geodes cracked |
| Bram's Carpentry | The first time you walk in (v359) | Bram: buildings from your gold, timber and stone; animals need a roof; orders by phone; shut Tuesdays |
| The Lantern | The first time you walk in (v359) | Hob: food puts back energy; noon to midnight; evenings are when to meet the village |
| Hollowmere Clinic | The first time you walk in on your own feet (v359; waking there after a faint does not count) | Maren: the tonic, the faint bill, her hours, bed before 2 |
| Hollowmere Museum | The first time you walk in (v359) | Aldous: one of each find, rewards as the cases fill, something rare for all of them |
| Tamsin's Ranch Supply | The first time you walk in (v359) | Tamsin: animals only with a coop or barn, hay for winter, pet them daily; shut Mondays and Tuesdays |
| Wardens' Lodge | The first time you walk in (v359) | Hale: slaying goals and their rewards, weapons opening up with depth |
| Town hall | The first time you walk in (v360) | The narrator gives the clerk's words: the records, and the old wing whose rooms reopen the roads |
| The Starlight Picture House | The first time you walk in (v360) | The usher: one film a season, bring a neighbour who loves its kind, snacks help |
| The Oasis | The first time you walk in (v360) | Salma: ruby stalk seed found nowhere else (spring or the greenhouse), the trader's daily swap |
| The Gilded Dune | The first time you walk in (v360) | The cashier: coins don't change back, the slots keep a little over a night |
| The Sunken Cavern | Its first floor, the first time (v361) | Where you stand: gold and umbrite, no lift (every visit starts at the top), shafts that drop you floors and hurt |
| The Ember Vent | Its first floor, the first time (v361) | Where you stand: lava you go round, cinder shards worth keeping, a forge ten floors up |
| The forge | The vent's floor 10, the first time (v361) | Where you stand: gems set in a blade for cinder shards (up to three), the rarest stone for an enchantment |
| The Smoke Peak | Its first floor, the first time (v362) | Where you stand: ten floors up, a tide nut by the first ladder of every second floor, back at the mouth when you faint or leave |
| The summit | The peak's floor 10, the first time (v362) | Where you stand: the quiet room at the top and what was left there |
| Into the Hollow | Your first time on the Hollow's floor 1 (v358) | Where you stand; the narrator: ladders under rocks, richer and harder deeper, every fifth floor a checkpoint |
| You blacked out | The first faint (v358), in place of the note | The clinic's ward; Maren: why you fell, eat or turn back, the bill |
| The dark closes in | The first time sanity runs out (roadmap 138a; it was Out on your feet, the 2 am faint, v358) | Where you stand, then the night ends |
| The long night | The first time you are still up at 2 am (roadmap 138a) | On the farm: a shadow watches, the Lamplighter explains sanity; the meter appears. You are back where you stood |

## Controls

- v300: three item slots after the tools on the hotbar, on keys 0, - and = (rebindable; the nine tool keys did not move): any item from the bag, put there from the Bag by picking the item and pressing the slot's key, its Item slot buttons, or dragging it onto an Item slot zone. Hold food there and press Use to eat it (the prompt says how much energy); harvesting, forage, doors and neighbours still come first. A slot keeps its item when you run out (dimmed), and fills again when you have more. LB and RB step through the tools and the filled item slots. On a phone an empty item slot is hidden. Farmer two's hotbar stays tools only.
- v129: with a second controller, press A on it to bring in a second farmer (their own look) on the same screen. They walk with the stick, go where you go when you change map, and leave by holding B (443) or when their controller disconnects. Dialogs and the menu stay the first player's.
- 442: farmer two's LT picks the seeds and switches them, or what the kit places, as yours does. Their choices are their own (`G.S.partner.seedSel`, `kitSel`; a save from before starts them on yours). The seeds and the kit themselves are shared.
- 443: farmer two can join while the farm is being played (`mayJoin()`: not on the title screen, the new farm screen or during a scene); an A pressed too early is answered once they can. Their look is asked for at each joining until they press Done. B held for a second (`PAD.leave`) sends them home; a tap says so.
- 444: both farmers can work a dialog at once: each has their own place in it, and it remembers each farmer's tab, chest and chosen piece apart.
- 445: what farmer two holds always shows at the top of their half. A notice about what you hold replaces the last one. The guide and tips stay in your half.
- 446: farmer two's Y opens the Bag in their half. The item slots are on your hotbar, so theirs leaves them out.
- 447: each farmer wears their own outfit (`G.S.partner.outfit`, `outfits`, `seasonOutfits`; a save from before starts farmer two in their look alone); the wardrobe's pieces, dyes and patterns are shared. Esme's mirror changes whoever looks in it. Neighbours remark on your clothes only.
- 457: an egg of the hunt lies only where the hunter can walk from where they start it. 456: the secret friend shows in the Journal from Winter 18 until the gift is given.
- 448: the egg hunt runs while either of you is in the village, and both pick up eggs for one count and one prize. Maze Night puts out whoever is still inside. A festival's sanity lift is once a day for each farmer.
- 450: each farmer has their own line in the water (`G.P2.fishing`), at the same time as the other's, as in Stardew; the catch bar shows in its farmer's half. Each has their own seat.
- 451: whoever waits in bed lies in it, and what they hold does not change. Up all night, farmer two stays where they were too, or is home if the new day resets that place. Their open dialog closes with the day.
- v130: once in, the second farmer's A uses what they hold, through the same rules as yours (tools, talking, gifts, doors, map exits, which take you both), and LB and RB step through their hotbar. They have their own energy (270, refilled each morning, saved); the bag and gold are shared.
- v144: both farmers can have a dialog open at once (a shop each, the bag and a chest): each in its own half, each worked by its own player.
- v334 (roadmap 116c): farmer two names themselves: their look dialog has a letter pad their controller can type on (A presses a letter; each word starts in capitals and goes on in small letters, so there is no shift key; space, hyphen and apostrophe, Delete and Clear). Done keeps it; left empty, the name stays as it was. The dialog opens again from Name and look on the Wardrobe tab of their Bag.
- v333 (roadmap 116b): what farmer two does shows up for them: what they gather flies to them with its "+n" label over them, their swings' dust, sparks and splashes play on their own map in their half wherever you are, and a hit on them shows its number over them without shaking your screen.
- v332 (roadmap 116a): farmer two has their own skills and professions (Stardew co-op; Nuno). What they farm, fish, mine, forage and fight levels them, not you; their levels give their own bonus items, tool energy, catch bar and profession choices (offered in their half, and again each morning they play while one waits); their milestones raise their own energy top, and combat their health top. Gold, the bag, tools, books and mastery stay shared (73a). On a farm where they had already played, they start with a copy of your skills (save step 10); one who never had starts at level 0.
- v143: farmer two has their own health (v332: their own top, from their combat skill; full each morning), shown as "Their HP" when hurt or where monsters live. Monsters hurt whichever of you they reach; at zero farmer two faints to the clinic with the same bill as yours (from the shared gold) while you play on. Your shoes, rings and professions protect them too (gear is shared).
- v142: farmer two is kept with the farm: the first time they join they pick a shirt and hair, and they get their own bed in the farmhouse (on free floor in the bed corner, never over furniture). When they rejoin they come back where they were, holding what they held. The day ends when both of you are in bed: whoever lies down first waits, walking gets you up, and if they leave while you wait the night comes. Passing out at 2 am still takes you both home.
- 180m: farmer two's look is the creator's own Look, Face and Clothes tabs (body, skin, hair and its second colour, facial hair, glasses, jewellery; eyes, brows, nose, mouth, face shape, marks; shirt, trousers, shoes, a dress or overalls, a jacket, patterns), with the turning preview, Randomise and their name's letter pad, in their half. Free, as before (first join, or their Bag's Wardrobe tab). The festival styles show and open with the farm's card, since looks are the farm's: one card serves both farmers. One look screen at a time: while theirs is open, Esme's mirror waits, and the other way round.
- v141: a dialog belongs to whoever opened it and covers their half; the game does not pause, so the other farmer plays on. Farmer two works theirs with their controller. Only one dialog at a time; the menu still pauses both. 422: a dialog of theirs closes when they leave; yours then takes the whole window and pauses the game.
- v140: you go separate ways: farmer two takes map exits and doors alone and their half shows where they are. In the mine you share one floor: whoever changes floor brings the other along if they are down there. 449: whoever comes in while the other is down there joins their floor (at its landing) and moves nobody, creatures stay on each map while either of you is there, and tremors, rising water, fire vents, gusts and ledges, smoke, sinking sand, crumbling bridges, falling floors, runes and bombs act on both of you, and on farmer two alone. 452: so do the catacombs, the north tomb, Gloamwood's stone, the Briarwild, Mournfield, the Dunes, the Sun Vault and the Sunless Stair: a visit lasts while either of you is there, each rests once a visit at the brazier, the fire ring and the water, and each finds their own way through the Turnabout. A gate that falls as a fight starts shuts the other farmer out (beside the first, if they stood under it); if everyone inside is carried out, it rises and the fight starts over. 453: each half shows its own farmer's floor goal and guardian's panel. 454: both walk at 62 px a second, run at ×1.4 for 1 of their own energy every 10 s (a full push of the stick), and share what changes the pace: meals, drinks, boots, cleats, the Tailwind Treatise; the wind slows whoever is out in it. A creature's debuffs are yours alone: they neither slow, weaken nor hold farmer two. 455: what raises max energy (a meal, a wishfruit, the house) raises both limits at once; only whoever eats or buys is refilled. Each morning they wake beside you.
- v139: while they play the screen splits: you on the left half, them on the right, each half following its farmer (12 of the map's 24 columns at a time). Alone, the whole map shows.
- v137: not on a phone: on a touch-only screen with a short side under 600 px, the second controller's A shows a note instead of joining. Tablets, and touch screens with a mouse or trackpad, still play two.
- v136: they ride the horse too, one rider at a time (whoever gets on first), at its speed; going indoors sets them down and the horse waits outside.
- v134: they fish too, with their own A for the bite and the catch bar, one line in the water at a time (450: now one each). Their line holds them, not you.
- v131: their energy bar shows under yours while they play, and their own prompt (with A) floats over the tile they face. Your bed ends the day for you both: they wake beside you, rested as you are, and passing out at 2 am takes both home with 60% energy.
- v126: controllers (the browser's standard layout; fixed, not rebindable): stick or d-pad walks; A uses (held, it lifts the fishing bar); B closes a dialog or the menu or stops placing a building; X bag, Y crafting, View journal, L3 neighbours; LB and RB the previous and next hotbar slot; LT seeds, RT turn furniture, R3 whistle; Menu opens and closes the menu. In a dialog or the menu the stick or d-pad moves between buttons (left and right move a slider) and A presses. Once the pad is used, every key named in words, tips, scenes and menu buttons is the pad's, until a key, a click or a tap (438). B held for 0.7 s in play closes the tip that is up, or skips the guide; a tap is still the weapon's special. A on a name field or a list opens its letters or choices over the dialog (437). A shop or the bin opens on the first thing to do in it, buying keeps your place, and left and right stay in their row (438). LT with the kit in hand and several kinds in it switches what it places; otherwise it picks the seeds, and again switches them (441). The menu's Controls section lists the buttons.
- v119: every key below except Esc and ` can be changed in the menu (Controls: click a key, press the new one; Esc cancels, Backspace removes a second key, Reset keys goes back). Each action takes up to two keys. A key another action used moves to this one, and that action takes the old key; a change that would leave an action with no key is refused. Keys are kept per browser, like the sound settings, not in the save. Messages, the hotbar corners, the Use prompt and the menu buttons show the key as bound. The defaults are as listed here.
- v119: with Ctrl or Cmd held, keys stay the browser's (only Ctrl Z, undo, reaches the game), and holding a key opens a menu once rather than over and over.
- H whistles for the horse.
- R turns the furniture you face; U or Ctrl+Z (or Undo in the menu) undoes your last place, pick-up or turn today (v99). Neither touches neighbours' rooms or the world.
- Hotbar: 1 Hoe, 2 Can, 3 Rod, 4 Pick, 5 Sword, 6 Seeds, 7 Kit, 8 Axe (v19, added at the end so no key moved).
- The seed slot plants the selected seed type. Press 6 or Q again (or tap the slot again) to switch to the next type you own, in-season types first.
- The kit slot places the selected crafted object on untilled farm grass. Press 7 again to switch. Face a placed object and press Use to open it (load, collect, pick up).
- I opens the bag, C opens crafting.
- V switches the HUD between full, minimal and hidden (v112).
- v307: the tile outline shows only with the hoe, can, seeds or kit in hand (data/reach.js REACH.outline).
- v306: Use reaches the nearest thing: the tile in front, else under you, else either side of the tile in front or of you (nearest first); the prompt and outline show the pick. Exact as before: the hoe, can, seeds and kit on farmland, the weapon everywhere, and any tool aimed at something solid. The mouse or a tap acts on any of the 8 tiles around you or your own.
- v305: Use on a chair, stool, bench, sofa or armchair (or walking into one for 0.3 s) sits you on it, facing its way; any step, Use or tool stands you up. Your own placed seats open their dialog first (it has a Sit button). Only the first farmer sits. v356: seated, the body folds at the hips (data/seats.js `fold`, 2 px): it drops onto the seat and the legs shorten by as much, so the legs and shoes still show (sideways they reach forward); facing up the seat's back hides them. v357: facing up you sit 4 px higher (`rise`) so your head and shoulders show over the back; benches in floor plans take `dir` like chairs (down or up), and no seat faces straight into a wall (tests/seats.test.mjs).

## Values: the Stardew scale

Numbers follow Stardew Valley's tested economy by role (v11): each item uses the scale and ratios of its closest Stardew counterpart, refitted to our growth times, with our own names. Energy is Stardew's model: 270 base, 2 per hoe, watering and pickaxe use, 8 per fishing cast. See CLAUDE.md.

## Content

### Crops

Profit per day = (sells - seed) / days, one harvest per seed.

| Crop | Seed | Days | Sells | Profit/day | Seasons |
|---|---|---|---|---|---|
| Lettuce | 30g | 3 | 45g | 5.0g | Spring |
| Radish | 20g | 3 | 45g | 8.3g | Spring, Summer |
| Red onion | 30g | 3 | 52g | 7.3g | Autumn |
| Turnip | 25g | 4 | 40g | 3.8g | Spring, Autumn |
| Cucumber | 35g | 5 | 60g | 5.0g | Summer |
| Celeriac | 50g | 6 | 110g | 10.0g | Autumn |
| Fava bean | 65g | 6 | 105g | 6.7g | Spring |
| Sweet pepper | 45g | 6 | 95g | 8.3g | Summer |
| Melon | 80g | 7 | 180g | 14.3g | Summer |
| Pumpkin | 100g | 8 | 235g | 16.9g | Autumn |
| Carrot | 15g | 3 | 35g | 6.7g | Spring |
| Frost kale | 50g | 6 | 100g | 8.3g | Winter (outdoors) |
| Wheat | 10g | 4 | 25g | 3.8g | Summer, Autumn (v30; flour at the mill) |
| Beet | 20g | 6 | 100g | 13.3g | Autumn (v30; sugar at the mill) |
| Gleamfruit | 400g | 13 | 750g | 26.9g | Summer (v32; Stardew's starfruit) |
| Potato | 50g | 6 | 80g | 8.3g with the extra | Spring (v335; Stardew's potato: a quarter of harvests give one more) |
| Kale | 70g | 6 | 110g | 6.7g | Spring (v335; Stardew's kale) |
| Garlic | 40g | 4 | 60g | 5.0g | Spring (v335; Stardew's garlic) |
| Bluebell | 30g | 7 | 50g | 2.9g | Spring (v335; a flower, Stardew's blue jazz) |
| Primrose | 20g | 6 | 30g | 1.7g | Spring (v335; a flower, Stardew's tulip) |
| Red cabbage | 100g | 6 | 207g | 17.8g | Summer (v336; Stardew's red cabbage, 9 days there) |
| Cornflower | 100g | 7 | 140g | 5.7g | Summer (v336; a flower, Stardew's poppy) |
| Marigold | 50g | 8 | 90g | 5.0g | Summer (v336; a flower, Stardew's summer spangle) |
| Sweet potato | 60g | 6 | 120g | 10.0g | Autumn (v337; Stardew's yam, 10 days there) |
| Pak choi | 50g | 4 | 80g | 7.5g | Autumn (v337; Stardew's bok choy) |
| Buckwheat | 70g | 7 | 150g | 11.4g | Autumn (v337; Stardew's amaranth) |
| Cardoon | 30g | 8 | 160g | 16.3g | Autumn (v337; Stardew's artichoke) |
| Dahlia | 200g | 7 | 253g | 7.6g | Autumn (v337; a flower, Stardew's fairy rose, 12 days there) |

v335 (roadmap 117): more crops, by Stardew's crops by role, a season a release. Crops of 8 days or less keep Stardew's numbers; longer ones grow in about 0.6 of its days with its profit per day kept. Flowers (the flower shape) sell, gift and give a little energy but are never jarred or juiced (data/crops.js PRESERVABLE); bee boxes turn them into flower honey (v338, below). A crop may be sold in one place only: the Oasis (ruby stalk) or a festival's stall (strawberry, at the Egg Hunt in packs of 5, as Stardew's Egg Festival sells them).

Fiber seeds (v33, Stardew's fiber seeds): crafted from 1 mixed seeds packet, 5 wood (for sap) and 1 stone (for clay). They grow outdoors in every season, need no water, and give 4 to 7 fiber after 7 days. Not sold at the stall. The Wilds grow 6 weeds a day; any tool cuts one for 1 fiber, free. They are solid until cut (as on the farm) and grow only on open grass with nothing but grass and scenery beside them, off neighbours' spots, and never where they would cut open ground off from the exits.

Regrowing crops (the plant stays; regrow = days to the next harvest):

| Crop | Seed | Days | Regrow | Sells | Seasons | Stardew role |
|---|---|---|---|---|---|---|
| Snap pea | 60g | 6 | 3 | 40g | Spring | Green bean |
| Cherry tomato | 50g | 7 | 4 | 60g | Summer | Tomato |
| Summer squash | 45g | 5 | 3 | 45g | Summer | Summer squash |
| Sweet corn | 150g | 9 | 4 | 50g | Summer, Autumn | Corn |
| Broccoli | 60g | 6 | 4 | 70g | Autumn | Broccoli |
| Lingonberry | 200g | 5 | 4 | 70g x2 | Autumn | Cranberries |
| Strawberry | 100g | 8 | 4 | 120g | Spring (v335; seeds at the Egg Hunt only) | Strawberry |
| Blackcurrant | 80g | 8 | 4 | 50g x3 | Summer (v336; 13 days in Stardew) | Blueberry |
| Aubergine | 20g | 5 | 5 | 60g | Autumn (v337) | Eggplant |
| Black grape | 60g | 6 | 3 | 80g | Autumn (v337; 10 days in Stardew) | Grape |

Seed packets: wild seeds (40g, one per season, 6 days) grow one of that season's two forage items; mixed seeds (20g) become a random in-season crop when planted (any crop in the greenhouse).

Giant crops: melon, pumpkin and fava bean (Stardew role: melon, pumpkin, cauliflower). A ripe 3x3 block on the farm has a 1% chance each night to merge into a giant crop; chopping it (hoe, pickaxe or sword, 6 energy, Stardew's 3 axe swings) gives 15 to 21 plain crops. Not in the greenhouse.

### Fruit trees (general store, slot 7)

Saplings grow 28 days in any season, then grow one fruit each morning of their season (every morning in the greenhouse), holding up to 3. Fruit quality rises one tier a year after the tree matures (fine, prime, heirloom). Trees need a free tile between them. Fruit left on a tree drops when its season ends.

| Sapling | Price | Season | Fruit sells | Stardew role |
|---|---|---|---|---|
| Plum | 2000g | Spring | 50g | Apricot |
| Loquat | 3400g | Spring | 80g | Cherry |
| Fig | 4000g | Summer | 100g | Orange |
| Nectarine | 6000g | Summer | 140g | Peach |
| Pear | 4000g | Autumn | 100g | Apple |
| Persimmon | 6000g | Autumn | 140g | Pomegranate |

A tree pays back in about a year and a half outdoors, as in Stardew.

Melon and pumpkin stay the best crops per tile, as their counterparts are. Start: 500g, 6 turnip seeds, 3 radish seeds.

### Forage (3 per day in the Wilds since 362, 6 before; each spot picks one of the season's two items)

| Season | Items |
|---|---|
| Spring | Wild leek 60g, Wood sorrel 40g |
| Summer | Sunberry 80g, Wild thyme 50g |
| Autumn | Hollow cap 40g, Rosehip 80g |
| Winter | Frost root 70g, Ice moss 100g |

### The catch bar (v41)

Stardew's bobber bar by role: after a bite, hold Use to lift your bar (it falls when you let go and bounces at the bottom). The meter starts at 30%, fills 22% a second while the fish is inside your bar and drains 30% outside; full lands the fish, empty loses it. Fish swim faster and pause less with difficulty, and from difficulty 3 they dart. A bot reacting every quarter second lands about 75 to 90% of easy fish and 40% of the hardest.

- Bar height: 28 of 120, + half the rod's and enchantment's old zone bonus, + 1.5 per fishing level, x1.3 steady hand, x1.25 cork bobber.
- Treasure (15%, doubled by the treasure hunter): keep it in the bar to fill its meter; one roll of bait, coal, ore, geodes, quartz, tidestone, the fishing book, wild bait or the tide ring.
- Trash (8% of bites, caught at once): driftwood, sodden letter, broken glass, old boot. Recycler (25 wood, 25 stone, 1 iron bar; Stardew's): driftwood to wood or coal, letter to fiber or cloth, glass to quartz, boot to stone, coal or iron ore.
- Bait (Stardew: 1 bug meat for 5; ours 1 chitin for 5 since v251, 1 gel before) halves the wait, needs the ashwood rod. Wild bait (10 fiber, 5 gel, 5 chitin for 5; Stardew's 10 fiber, 5 slime, 5 bug meat): wait x0.75, 25% double catches.
- Ironwood rod (Stardew's iridium rod, 7,500g) takes tackle, 20 catches each: spinner (2 iron bars; bites 25% sooner), cork bobber (10 wood, 5 hardwood, 10 gel; bar +25%), trap bobber (1 copper bar, 10 gel; drain x0.67), lead bobber (1 iron bar, 10 stone; no bounce), treasure hunter (2 gold bars).
- Bobber styles: six colours, a new one every 25 fish.

### Crab pots, legends and the gold pan (v42)

- Crab pot (Stardew's: 40 wood, 3 iron bars), placed on Wilds pond water (not the ice hole). Bait it (one bait); next morning: pond crayfish 75g (35%), mud snail 65g (30%), reed winkle 20g (20%), trash (15%); Stardew's freshwater crayfish, snail and periwinkle. Pots keep working under the winter ice.
- Legendary fish (difficulty 6, one each; a bite is the legend 5% of the time once you qualify):

| Fish | Sell | When | Fishing level | Stardew |
|---|---|---|---|---|
| Old Mossjaw | 5,000g | spring, rain | 10 | Legend |
| Sunfin | 1,500g | summer | 5 | Crimsonfish |
| Dusk angler | 900g | autumn | 3 | Angler |
| Frostcrown | 1,000g | winter, ice hole | 6 | Glacierfish |

- Gold pan, hotbar slot 9 (added at the end, no key moved): a shimmering spot appears in the pond on half the days outside winter; panning costs 4 energy, rolls the loot once per pan level, and 30% of the time the shimmer moves elsewhere. Loot: copper ore 3 to 8 (35%), iron ore 2 to 6 (25%), coal 2 to 5 (15%), gold ore 1 to 4 (12%), quartz (8%), umbrite 1 to 2 (3%), a geode (2%).
- Pans at Bram's (Stardew's): steel 5,000g + 5 iron bars (2 finds), gold 10,000g + 5 gold bars (3), umbrite 12,500g + 5 umbrite bars (4).
- Bait at the seed stall: 5g (Stardew's fish shop).

### The beach and the forest (v43)

210: the beach is a bay of 40 x 26 (data/beach.js), grown east and south so the old strand keeps its tiles: the strand, pier and Rook's shed in the west, the wreck and rock pool along the bending shore, the grassed point with its light in the east. The light turns all night; the driftwood fire burns from 18:30 to midnight unless it rains, storms or snows. Forage stays at 5 a morning (Stardew's beach, a similar size, has a handful too), so finds lie farther apart.

v164 (roadmap 75f): Pudding, the village cat (data/atmosphere.js CAT): a new warm spot every hour and a half from 7:00 to 20:00, seeded by the day; asleep 13:00 to 16:00; in during rain, storms and snow. Use pets her.

v163 (roadmap 75f): winter water: the mere and the village pond freeze in winter like the Wilds pond; fish the mere through its ice hole off the end of the dock; the village pond has no hole. Rivers and the sea never freeze.

v162 (roadmap 75f): life in the water, drawn only: fish jump on lakes, ponds and rivers (spring to autumn), ducks paddle slowly with their lower hulls beneath the waterline on the mere and the village pond (spring to autumn), frogs at the water's edge on summer evenings (19:00 to 23:00, not in rain).

v161 (roadmap 75e): Garrow's boathouse counter (9:00 to 17:00, shut Thursdays), Stardew's fish shop by role: bait 50g for 10, trap and lead bobbers 500g, spinner and cork bobber 600g, treasure hunter 750g, crab pot 1,500g (still craftable).

v160 (roadmap 75d): the mere, east of the village's lower lane (40 by 28): open water ringed with reeds, the shut boathouse and its dock (fish from its end), two plots for the lakeside homes of 75e. Its fish (Stardew's perch, eel and pike by role): Mere perch 55g d2 spring and summer (Reed perch until 361, the name of the Wilds pond's own), Mere eel 85g d3 autumn, Frost pike 100g d3 winter.

v159 (roadmap 75c): Hollowmere Village is 40 by 28 tiles and the town 40 by 24, both grown east and south. The village keeps its square and north row; Esme and Kit live on the east road behind a hedge, Nell and Rook on a new lower lane with two empty lots, the old south row is a green with benches and Nell's garden, and a pond in the south-east has the river's fish. In town the Anvil stands at the east edge (its old spot is a green with benches), with the coach stop and the ridge path at the new east edge.

Stardew's beach and Cindersap forest by role. The farm's new path south (10, 14) leads to Brackenwood; the village's path south (11, 26 since v159) to Saltreach Beach. Each morning the beach has 2 forage spots besides the tide's, Brackenwood 3 (one more with the tracker; 362: 5 each before); the sea and the river never freeze.

| Sea fish | Sell | Seasons | Diff. | Stardew |
|---|---|---|---|---|
| Salt sprat | 30g | spring, autumn | 1 | anchovy |
| Harbour pilchard | 40g | spring, autumn, winter | 1 | sardine |
| Coral snapper | 50g | summer, autumn | 2 | red snapper |
| Sand flatfish | 100g | spring, summer | 3 | flounder |
| Bluefin | 100g | summer, winter | 4 | tuna |
| Inkfish | 80g | winter | 3 | squid |
| Spiny blowfish | 200g | summer | 5 | pufferfish |
| Rock octopus | 150g | summer | 5 | octopus |

| River fish | Sell | Seasons | Diff. | Stardew |
|---|---|---|---|---|
| Redfin | 30g | spring, summer | 1 | sunfish |
| River bass | 50g | spring, autumn | 2 | smallmouth bass |
| Silver shad | 60g | spring to autumn | 2 | shad |
| Run salmon | 75g | autumn | 3 | salmon |
| Striped trout | 150g | autumn, winter | 4 | tiger trout |
| Goldfin | 100g | summer | 5 | dorado |
| Mud catfish | 200g | spring, autumn, rain only | 5 | catfish |

- Beach forage (Stardew's): ridge clam 50g, sand cockle 50g, sea coral 80g all year; purple urchin 160g (summer); spiral shell 120g (winter).
- What the sea leaves besides (211; Stardew's tide pools and its shell days, Summer 12 to 14), over and above the five:

| Find | Where and when | How many | Sell | Stardew counterpart |
|---|---|---|---|---|
| Bay oyster, rock mussel | The far shore, from the wreck to the point, within 2 tiles of the sea; all year | 2 a morning | 40g, 30g | Oyster 40g, mussel 30g |
| Sea coral or purple urchin | The rock pool (Use it); all year | 1 a day | 80g, 160g | Tide pool coral 80g, urchin 160g |
| Shell tide: clams, cockles, coral, oysters, mussels | The whole beach, Summer 12 to 14 | 8 more a morning | as above | Extra beach shells, Summer 12 to 14 |
| Moonbow shell | The whole beach, Summer 12 to 14 | 1 a morning | 300g | Rainbow shell 300g |

  The moonbow shell cannot be jarred, and no request asks for it. The balance bot, which picks up everything, earns about 300g a day more in forage (about 12%).
- Forest forage (Stardew's): wood narcissus 30g, honeycomb morel 150g (spring); curled fern 90g, sweet vetch 50g (summer); gold chanterelle 160g, wild hazelnut 90g (autumn); winter holly 80g, frost berry 150g (winter).

### The Duskmarch (v303)

West of the village and the town. Stardew's Secret Woods and the Wilderness farm's night monsters by role; our own maps. The woods are a maze with loops carved from a fixed seed (the same every game), roughened to read as forest, then choked with weeds.

| Map | Size | Ways in | What is there |
|---|---|---|---|
| Gloamwood | 48 x 32 | village west (rows 4 and 20); Tangle (2); Mournfield (north) | Winding woods, a still pool, Brackenwood's forage (2 a day), weeds, day creatures |
| The Tangle | 40 x 32 | Gloamwood (2); Mournfield (north) | One-tile ways and dead ends, a stone glade, Brackenwood's forage (2 a day), weeds, day creatures |
| The Briarwild (203) | 72 x 56 | Tangle west edge (row 23) | A zone of its own (below), Brackenwood's forage (3 a day), weeds, tougher day creatures (11 to 14) |
| Mournfield (204) | 76 x 60 | town west (row 8); Tangle and Gloamwood (south); two stairs from the crypts | Six wards round a ruined chapel (below); the dead rise after 8 pm |
| The north tomb (204) | 44 x 38 | Mournfield, the far end of Vault Street (62, 6), always open; a stair up to the Founders' Court | A walk round a shut chamber, three family vaults, a chest of grave goods (once), the bier with the barrow piece of the key |
| The chapel catacombs (204) | 84 x 80 | Mournfield's chapel crypt door (35, 25), with the key; a stair up to the Founders' Court | A nave, four chapels, three wings, a drowned undercroft, the choir and the warden's apse (below) |

Weeds (Stardew's weeds and scythe): solid until a weapon swing reaches them, no energy; fiber 50%, mixed seeds 3%, 5 health 6% when hurt, 1 foraging XP. They grow back each morning.

| Creature | Where, when | Moves | HP | Damage | XP | Drops |
|---|---|---|---|---|---|---|
| Bristle hog | woods, any time | charge | 14 | 8 | 7 | bone shard, fiber |
| Thorn wasps | woods, any time | flying swarm of 2 to 3 | 4 | 5 | 3 | chitin, honey |
| Stump lurker | woods, any time | mimic (a stump) | 12 | 7 | 6 | wood, hardwood, mushroom |
| Grave rattler | Mournfield, night | walk | 18 | 12 | 10 | bone shard, iron |
| Barrow shambler | Mournfield, night | walk, slow | 30 | 15 | 14 | bone shard, cloth, gloommote |
| Mourning haunt | Mournfield, night | phase | 16 | 10 | 12 | wisp silk, gloommote, sunmote |

137i: a Mourning haunt heals by half the damage it deals (Grave thirst), never past its full health.

**The Briarwild (roadmap 203, data/briarwild.js).** Nuno (December 2026): the western forest was too simple, the chest too easy, no sense of exploration. The Tangle's chest is broken open and its key piece dragged west, to the heart of this wood. Every step solved is saved; a fight or a crossing under way starts over when you leave.

| Place | Steps from the way in | Challenge | Solved |
|---|---|---|---|
| The camp | 5 | a notice with what the wood is; a fire that fills your health once a visit | |
| The Combs (north) | about 200 | three nests (3 swings each) send a wasp pack every 6 s, at most 8 wasps | nests down, root cut (4 swings) |
| The Fen (south) | about 90 | tussocks sink 0.55 s after you step on them, back after 3.5 s; two false ways; a fall: 10 damage, back to the bank | root cut: they hold for good |
| The Turnabout (west) | about 75 | leave by north, west, south, east; a wrong side turns you out with 2 hogs after you | past it a closed hollow, 4 guards, root cut: the hollow opens |
| The rhyme stone (north-west) | about 155 | gives the Turnabout's order as a riddle | |
| The heart | 25 | three rows of briar, one withers per root; then the Thornback | chest: the thicket piece, 10 hardwood, 5 iron, 3 geodes |
| Three caches | 36 to 200 | dead ends in the north-west, south-west and south-east | once each: 8 copper and a geode; 6 coal and 4 hardwood; 5 iron and a geode |

The Thornback: the Gravewarden's formula (about ten bristle hogs in one) between the Rootgnawer and the Gravewarden: 110 health before scale (1,540 in play), 16 damage, 70 XP, calls 2 hogs at 66% and 33%, dazed 2.2 s when its rush hits a standing stone; 3 to 5 bone shards, 4 to 8 hardwood, a geode half the time. The wood's creatures have 1.5 times the health and 1.25 times the damage of Gloamwood's (the Hollow's dangerous floors). Caches and the chest are Stardew's early treasure floors by role.

The key chain (97a, 97c): the crypt key is in three pieces. The chest at the heart of the Briarwild gives the thicket piece (203; it was in the Tangle, guarded by an ambush). Gloamwood's mossy stone (8, 4) gives the moss piece only from 8 pm, after 5 of the dead it calls up are gone. The north tomb's bier gives the barrow piece. Corvin joins them at the Anvil (inside, not by phone). The key opens the chapel crypt door (35, 25). Leaving a map mid-fight starts that guard over.

**Mournfield and the crypts (roadmap 204, data/mournfield.js, data/catacombs.js).** Nuno (December 2026): a unique zone, intricate and complex, with an atmosphere of its own; crypts that feel like real crypts. Built again on the same key chain and the same saved steps. The graveyard's colour is drained by day (MOOD drain), mist lies on it at every hour, and a bell tolls. Each ward buries its own way (272, BURIALS): which stones it has and what lies at their feet.

| Ward | What is there |
|---|---|
| The chapel (middle) | roofless, its floor broken up; the crypt door in its nave |
| Vault Street (north-east) | 16 mausolea; three rows railed across but for one gap each, so the way zigzags to the north tomb |
| The Rows (south-east) | the town's dead, close together, a mound before each stone; the way to Gloamwood |
| The Paupers' field (north) | crosses and mounds |
| The Sunken Plot (south-west) | black pools, open graves, weeds; the way to the Tangle |
| The Founders' Court (north-west) | walled, its gate bolted inside: reached only by the stairs from the two crypts; then unbolted for good |

The mourners: four stone figures in the court turn a quarter when pushed. Four graves, one in each of four wards, with a candle that never goes out, say where each looked in life. Turned right, the court gives up 4 dead, then the founders' tomb opens: 5 gold ore, 5 iron ore, 3 geodes, 2 gloommotes, once (Stardew by role: a treasure room some way down its mines).

The north tomb: a grave lamp in each family vault burns for 30 s; all three alight at once raise the bier's gate, for good. Coffins with someone in them burst when you come within 3.2 tiles; both crypts are dark but for candles.

| Catacombs | Challenge | Saved when |
|---|---|---|
| Stair hall | 2 rattlers and a shambler each visit; an empty niche in its west wall is a door to the undercroft | the niche opened |
| Drowned undercroft (optional) | a causeway over black water, dead ends, 4 dead; a chest: 4 gold ore, 4 iron ore, 5 coal, 3 geodes | the chest emptied |
| Nave | the great gate at its head, held by three seals; the brazier: full health once a visit | brazier lit: the chapel door lands you here |
| West: the ossuary | a darker maze of bone walls (seeded, the same in every game), 5 dead; four sconces at far dead ends | all four lit: a seal |
| East: the bell vault | past 9 x 3 spike plates in a wave (2 s cycle, 0.8 s up, 0.15 s a column, 14 damage); levers under an owl, a key, a bell and a crow. Each keeper's tomb, in the four chapels off the nave, says which watch was theirs: bell, crow, owl, key. A wrong pull: all reset, 2 rattlers | the right order: a seal |
| North-east: the fallen gallery | a winding way of cracked floor over a pit, falling 0.45 s after you step on it, stone to rest on at four bends, three false turns; 2 haunts; a fall: 12 damage, back to the start | the far side reached: braced for good, a seal |
| The choir | gates shut on three waves (3, 4, 6 of the dead) | all three beaten |
| The warden's apse | the Gravewarden (v347: a creature of its own, data/monsters.js): 320 health, 18 damage, 2 rattlers at 66% and 33%, quicker below 33%; 100 combat XP and 6 to 10 bone shards, 1 to 2 iron, a gloommote half the time (ten rattlers' worth); the gate shuts behind you | it falls: the sarcophagus opens, and a stair up to the Founders' Court |

The dead below ground (the north tomb and the catacombs) have 1.6 times the health and 1.25 times the damage of Mournfield's night. The sarcophagus gives the gravewarden blade once: sword, 21 damage (Stardew's bone sword, 20 to 30, refitted like the claymore to our greatsword), twice that (240, Nuno: was 1.5 times) against grave rattlers, barrow shamblers, mourning haunts, bone walkers and sand wraiths. The crusader enchantment stacks with it. Stardew by role: the Skull Key chain (a key won in one dungeon opens the next); the north tomb's chest is a treasure floor's chest (a handful of ore, coal and geodes).

The woods hold 4 to 7 creatures, back each time you walk in. Mournfield: 6 to 8 at nightfall, 2 to 3 more every 30 minutes, at most 18 (204: about three times the ground; were 3 to 4, 1 to 2 and 10). Strength sits beside the Hollow's floors 10 to 25 (Stardew's wilderness night monsters sit beside its early to middle mine floors).

### The mountain lake and the quarry (v44)

Stardew's mountain lake and quarry by role. The Wilds' path north (21, 1) leads to Cragmoor; the mountain's east path to the quarry. Cragmoor has 2 forage spots a morning; its lake never freezes.

| Lake fish | Sell | Seasons | Diff. | Stardew |
|---|---|---|---|---|
| Lake carp | 30g | spring to autumn | 1 | carp |
| Stone bullhead | 75g | all year | 2 | bullhead |
| Ridge chub | 50g | all year | 2 | chub |
| Big-mouth bass | 100g | all year | 3 | largemouth bass |
| Moon carp | 150g | autumn, winter | 4 | midnight carp |
| Old sturgeon | 200g | summer, winter | 5 | sturgeon |

- Mountain forage (Stardew's): hill dandelion 40g, crag leek 60g (spring); fire berry 80g, hill grape 80g (summer); wild plum 80g, bramble berry 20g (autumn); snow yam 100g, snow crocus 60g (winter).
- The quarry: 16 rocks every morning (54% stone, 27% copper, 19% iron; the Hollow's hit points and drops; v238: no gold, which comes from the Hollow's deep floors), 2 energy a swing, the pickaxe's tier and enchantment apply; 4% of rocks also give a geode (70%) or frost geode. v238: as in Stardew, the bridge to it on the mountain path is broken until the old wing's workroom is restored (Stardew's Crafts Room; Ashgrove's price for the room, 25,000g, is Joja's for the bridge); it is mended the next morning. Saves from before v238 start with it mended.

### The grove, the railway and the sewer (v45)

Stardew's secret woods, railroad and sewers by role.

| Place | Way in (Stardew) | What is there |
|---|---|---|
| Hidden grove (forest, west) | Fallen log at (1, 12): the copper axe, our second axe (the steel axe's large log) | 40 x 24 since v158, the first map larger than the screen (the camera follows you): east, a ring of old trees round a mossy clearing; south, a still pool. Pond and pool with the Glade skipper (75g, d3, all year; Stardew's woodskip); 3 forage a morning: wood ear 70g, glade mint 60g; 6 big stumps, 10 hits with the copper axe, 2 hardwood each, back every morning (Stardew's 6 large stumps) |
| Railway (Wilds, east) | Rubble at (22, 3) clears on Summer 3, year 1 (the landslide, same day) | 2 forage a morning: track poppy 45g, cinder berry 60g (summer); hot spring: an hour's soak gives 60 energy and half your health (the spa) |
| Sewer (village, west corner) | Grate at (2, 11): the rusty key in the floor 40 chest (Stardew's rusty key, from 60 museum donations) | Gutter pike 60g, d3, all year (Stardew's sewer has only the legend; scaled like a common river fish, the chub); Crooked carp 1,000g, d6, legend (Stardew's mutant carp, 1,000g); the Lamplighter from 18:00 |

| The Lamplighter sells | Cost | Limit | Stardew (Krobus) |
|---|---|---|---|
| Wishfruit | 20,000g | once | stardrop, 20,000g |
| Starstone | 5,000g | 1 a day | no direct counterpart (Krobus's rare daily item); about 7 times its 750g sell price |
| Cinder shard | 100g | 20 a day | solar and void essence, 80 to 100g |
| The Starlit Primer | 15,000g | once | Book of Stars, 15,000g at the bookseller |

### Fish (pond in the Wilds, 8 energy per cast)

| Fish | Sells | Difficulty | Seasons |
|---|---|---|---|
| Silver minnow | 35g | 1 | All |
| Stone gudgeon | 30g | 1 | Spring, Summer |
| Mud loach | 45g | 2 | Autumn, Winter |
| Spotted dace | 50g | 2 | Spring, Autumn |
| Reed perch | 55g | 2 | Spring, Summer |
| Copper rudd | 75g | 3 | Summer |
| Brook trout | 100g | 3 | Spring, Autumn |
| Frost char | 105g | 3 | Winter |
| Ice pike | 150g | 4 | Winter |
| Dusk grayling | 200g | 4 | Autumn |
| Golden carp | 300g | 5 | Summer |
| Lantern koi | 300g | 5 | Winter |
| Snow eel | 85g | 3 | Winter, ice hole only |
| Rime whitefish | 120g | 4 | Winter, ice hole only |

Five fish per season. Bite odds are weighted toward easy fish (weight 6 minus difficulty). The green zone shrinks and the marker speeds up with difficulty.

### Mine: the Hollow (cave at the top of the Wilds)

- Pickaxe costs 2 energy per hit. Stone takes 1 hit, copper 2, iron 3. Iron appears from floor 6.
- v365: creature damage follows Stardew by role and stops growing. The damage columns in the creature tables further down are from before v365; this table (data/monsters.js `dmg`, [base, every, cap]: base + floor/every, the growth stopping at cap) replaces them. Hollow kinds are read at their first floor, 50 and 120; Cavern, Vent and Peak kinds at strength 110, 150 and 190. Elites hit 1.5 times as hard. Counterparts: Stardew's green slime 5, bats 6 to 15, skeletons 10, shadow brutes 18 in the mines; serpents 23 and mummies 30 in the Skull Cavern; the volcano's 15 to 25.

  | Creature | Where | dmg | Damage |
  |---|---|---|---|
  | Slime | Hollow 1+ | [5, 10, 8] | 5 / 10 / 13 |
  | Hollow mite | Hollow 3+ | [4, 12, 6] | 4 / 8 / 10 |
  | Cave bat | Hollow 12+ | [6, 8, 10] | 7 / 12 / 16 |
  | Bone walker | Hollow 30+ | [10, 15, 6] | 12 / 13 / 16 |
  | Sand wraith | cavern | [0, 5, 30] | 22 / 30 / 30 |
  | Scorch rex | cavern, vent | [0, 7, 24] | 15 / 21 / 24 |
  | Magma sprite | vent | [0, 8, 22] | 13 / 18 / 22 |
  | Ember golem | vent | [0, 7, 26] | 15 / 21 / 26 |
  | Hollow serpent | Hollow 50+ | [12, 12, 12] | 16 / 16 / 22 |
  | Burrow beetle | Hollow 6+ | [5, 12, 7] | 5 / 9 / 12 |
  | Tusk boar | Hollow 15+ | [7, 10, 9] | 8 / 12 / 16 |
  | Stone ram | Hollow 35+ | [10, 12, 8] | 12 / 14 / 18 |
  | Gloom hound | Hollow 60+ | [12, 12, 8] | 17 / 16 / 20 |
  | Dune scuttler | cavern | [0, 6, 24] | 18 / 24 / 24 |
  | Sand bull | cavern | [0, 5, 32] | 22 / 30 / 32 |
  | Cinder hound | vent | [0, 7, 26] | 15 / 21 / 26 |
  | Magma ram | vent | [0, 6, 30] | 18 / 25 / 30 |
  | Pebble crab | Hollow 1 to 40 | [5, 15, 3] | 5 / 8 / 8 |
  | Burrow mole | Hollow 8 to 35 | [6, 15, 3] | 6 / 9 / 9 |
  | Soot puffs | Hollow 40 to 80 | [5, 20, 3] | 7 / 7 / 8 |
  | Lava lurker | vent | [0, 8, 22] | 13 / 18 / 22 |
  | Dust devils | cavern | [0, 10, 16] | 11 / 15 / 16 |
  | Ash swarm | vent | [0, 9, 18] | 12 / 16 / 18 |
  | Hollow spitter | Hollow 70+ | [10, 15, 6] | 14 / 13 / 16 |
  | Sand spitter | cavern | [0, 6, 24] | 18 / 24 / 24 |
  | Crag spitter | vent | [0, 6, 26] | 18 / 25 / 26 |
  | Moss slime | Hollow 20 to 60 | [6, 12, 4] | 7 / 10 / 10 |
  | Ember slime | vent | [0, 7, 24] | 15 / 21 / 24 |
  | Lantern wisp | Hollow 50 to 80 | [9, 15, 4] | 12 / 12 / 13 |
  | Tomb shade | cavern | [0, 6, 24] | 18 / 24 / 24 |
  | Shellback | Hollow 85+ | [12, 15, 6] | 17 / 15 / 18 |
  | Crag shellback | vent | [0, 6, 28] | 18 / 25 / 28 |
  | Storm wing | vent | [0, 8, 20] | 13 / 18 / 20 |
- v366 (roadmap 120a): the Hollow by depth, in bands of 20 floors (data/hollow.js; plan docs/sketches/120-hollow-by-depth.md). Each band: its own ground, floor shape, size and mechanic; later a landmark on its 10th floor and a guardian on its last.

  | Floors | Band | Shape | Mechanic | Built |
  |---|---|---|---|---|
  | 1-20 | The Rootways | two great chambers (13 to 16 by 10 to 12) and the winding tunnels between and off them, 40 x 26 (42% open, rocks on 12% of it; roadmap 191, was 36 x 24 with tunnels only) | cracked walls (3 pickaxe hits, 2 energy each; bombs break them): up to 3 shortcuts between tunnels 18+ steps apart on foot, up to 2 sealed pockets (60% each) of 3 to 5 copper or iron rocks (iron 35% from floor 6) | v366 |
  | 21-40 | The Flooded Galleries | islands over still water, 40 x 27: 6 to 8 round islands of radius 3 to 4.7 (191; were 8 to 11 of 2 to 4) besides the landing, joined by L-shaped plank bridges along a spanning tree; rocks on 18% of the land | fishing anywhere in the water: blindfin 45g (difficulty 2) and stonescale 300g (difficulty 4), all year (Stardew's ghostfish and stonefish) | v368 |
  | 41-60 | The Frost Halls | 9 to 12 long halls 3 to 5 wide (191; were 2 to 3), each crossing an earlier one (crossings lean to its far end, so they spread), 2 to 4 side rooms; ice across 30% of each hall's length on average; rocks on 13% of dry floor, 3% of ice tiles hold a rock that stops slides (never the ladder) | ice (v375: data/surfaces.js traction, systems/traction.js momentum): the keys push at 1.4 times walking speed a second, speed bleeds away at 0.35 a second (about half in two seconds), top speed 1.3 times walking, a wall gives back a quarter; you carry walking speed onto it and glide on mid-swing; farmer two and creatures the same; a charger's rush skids 0.5 s on; the ice cleats (shoes, defense 1, grip) give full control | v369, v375 |
  | 61-80 | The Bone Crypts | a 4 x 3 grid of chambers 9 x 7 (191; were 7 x 6), walls of one, two-wide doorways along a random depth-first tree plus 2 to 3 more for loops; pillars (2 x 2 rows) in half the chambers, bones in 40%, a cold brazier in half; rocks on 13% of the floor | darkness (data/hollow.js dark: your light 10 to 64 px, 1.4 times with the glow ring); a brazier takes 1 coal and lights 92 px round it for the visit | v370 |
  | 81-100 | The Magma Rifts | open basalt (5% boulders) cut by 2 to 3 lava rivers two wide, wandering, alternately across and down; 1 to 2 solid causeways and 2 to 3 crumbling bridges a river; any ground cut off (counting crumbling bridges as gone) gets a causeway dug to it; rocks on 22% | crumbling bridges (data/hollow.js LAVA): fall 2.5 s after you first step on one; on it then, burned for 15% of your health and back to the last solid ground (systems/rifts.js) | v371 |
  | 101-120 | The Crystal Hollows | 7 to 9 round geode chambers (radius 4 to 6.5; 191, were 3 to 5) besides the landing's, joined by two-wide tunnels along a spanning tree; 1 to 3 crystal pillars each where one cuts nothing off; rocks on 14% | resonance vaults (data/hollow.js CRYSTAL): on 70% of floors a 3 x 2 vault of 4 to 6 gold rocks behind an unbreakable crystal seal; three singing crystals (small, middle, large) in three chambers, struck small to large to shatter it, a wrong note resets (systems/crystals.js); the ladder is never in the vault | v372 |

  v367 (120b): landmarks and guardians (one-screen plan rooms; data/hollow.js). 263: each guardian also has its own attack and a piece in its room that throws it open (data/lairs.js; the table under Known issues).

  | Floor | What | Details |
  |---|---|---|
  | 10 | The Root Camp | lit (2.6 times the light), no creatures, the ladder in sight, a seam of 3 copper and 1 iron, the floor find chest at (4, 3); the campfire heals to full once a day for 30 minutes (the hot spring's role: Stardew's spa) |
  | 30 | The Sunken Shrine | lit, no creatures, the ladder in sight, a seam of 2 copper and 1 iron, a pool crossed by a bridge; the pool is the only water with the pearlgill, 500g, difficulty 5 (Stardew's ice pip by role) |
  | 40 | The Mossmother | a hopping slime boss, drawn 2.5 times as big: 300 health (about ten floor-40 moss slimes), 14 damage, 90 XP; sheds 2 moss slimes at 66% and 33%, faster below 33%; loot gel 8-12, fiber 3-6, a tidestone a quarter of the time. The ladder opens at (12, 12); the first time her hoard: 4 iron bars, 3 frost geodes, 2 tidestones, 10 gel. |
  | 50 | The Frozen Lake | lit, no creatures, the ladder in sight, a seam of 2 copper and 1 iron, a lake of ice 15 x 8 with four pillars, the ice cleats on a peg (found once; Terraria's ice skates by role) |
  | 60 | The Rimehorn | a charger boss on an ice rink with four staggered pillars (359; 323: the room is 28 x 19), drawn twice as big: 200 health times the chargers' toughness 2 (400), 18 damage, 120 XP; calls 2 bats at 66% and 33%; its rushes skid on ice, a pillar dazes it 2.4 s; loot iron 5-10, frost geodes 1-2, coal 3-6. Ladder at (14, 16); the first time its hoard: 5 iron bars, 4 frost geodes, a heartstone, 3 blast bombs. |
  | 70 | The Ossuary Chapel | lit, no creatures, the ladder in sight, a seam of 2 copper and 1 iron, two lit braziers and a bone altar: the dead's ward, defense +3 until the day ends (G.S.hollow.ward, read by buffs.js; cleared at day start), once a day (Stardew's +3 defense food buffs) |
  | 80 | The Bone Abbot | a walking boss drawn twice as big: 500 health, 20 damage, 150 XP; raises 2 bone walkers at 66% and 33%, faster below 33%; loot bone shards 8-12, iron 4-8, gold ore 2-4 half the time. The Sunken Cavern's door at (21, 14) on this floor whether the Abbot is beaten or not. The first time its hoard: 3 gold bars, 3 frost geodes, 2 heartstones, 4 blast bombs. |
  | 90 | The Forge Ruin | lit, no creatures, the ladder in sight, a seam of copper, iron and gold, a lava channel with a causeway; the smelter makes up to 5 bars a day at once on the furnace's recipe (5 ore + 1 coal), umbrite, gold, iron, then copper (Stardew's furnace takes half an hour a bar) |
  | 100 | The Ember Wyrm | a flying boss drawn twice as big: 650 health, 22 damage, 180 XP; calls 2 spitters at 66% and 33%, faster below 33%; loot cinder 4-8, gold ore 3-6, a magma geode half the time. The first time its hoard: 5 gold bars, 3 magma geodes, 2 heartstones, 4 blast bombs. |
  | 110 | The Geode Cathedral | lit, no creatures, the ladder in sight, a seam of gold and iron, six crystal pillars and the crystal anvil: up to 5 geodes a day cracked free, any kind (Corvin charges 25g each, data/guild.js CRACK_COST) |
  | 120 | The Prism Golem | a walking boss drawn twice as big: 800 health, 24 damage, 220 XP; sends a twentieth of each sword blow back (Prism sheen; 137i, a quarter until 258), about 280 health over the fight; calls 2 shellbacks at 66% and 33%, faster below 33%; loot gold ore 4-8, magma geodes 1-2, a heartstone 30% of the time. The first time its hoard: 2 umbrite bars, 4 magma geodes, 3 heartstones, 5 blast bombs. |
  | any | Floor types (v376, roadmap 121a) | data/floors.js FLOORS: plain (weight 5, from 1), clear (2, from 10, never a lift stop; a busy floor, now with a chest), key (2, from 5: a hatch three quarters of the way across the floor, its key on one creature that is not asleep, under the floor or in a pack; a chest by the hatch), ambush (2, from 8: no creatures; the ladder 85% of the way across, the cursed chest 45%; opening it calls 2 waves of 0.8 times the floor's creature count, at least 3, round it; then a chest and one more roll of its loot). When the way down opens, EXITS (2) ladders, two different types drawn by weight for the floor below, marked on a board (systems/floors.js); one unmarked before a landmark or lair; the lift and entrance give plain or busy (BUSY.chance) |
  | any | More floor types (v378, roadmap 121b) | collapse (weight 2, from 15: ladder 95% of the way across, the shortest way there cleared of rocks; after 3 s the roof falls from the landing at 2.2 steps a second, four times a second, cracking 2 steps ahead; caught, 15% of your health and placed just ahead of it; the last 2 steps before the ladder never fall, only where they join up with the ladder (a far dead end falls too); a chest by the ladder), runes (2, from 12: 4 runes spread by farthest-of-12 sampling; a rune lights as you step onto it, lasts 30 s; all lit at once opens the way down by the last one, with a chest), miner (2, from 6: no ladder rock; the miner 88% of the way across; the goal gives the direction of their voice; finding them opens the way down beside them and gives one roll of chest loot) |
  | own band | Band floor types (v379, roadmap 121c) | offered only for floors of their band (data/floors.js band), weight 3: seam (Rootways, from 3: two ladders and a chest walled in by cracked walls, 3 hits each), sunken (Galleries, from 22: no ladder rock; a bubbling pool beside reachable land; a catch from it opens the way down on its shore with a chest; fishing.js emits fish:landed), icefield (Frost Halls, from 42: 8 to 10 ice patches of 30 to 60 tiles; a chest out on the ice; the ladder under a rock), lightless (Crypts, from 62: no ladder rock; light 3 braziers (or all, if fewer) and the way down opens by the last, with a chest), eruption (Rifts, from 82: a caving floor that floods with lava, 1.9 steps a second, 20% burn), song (Crystal, from 102: no ladder rock; a tablet tells a random order for the three singing crystals; a wrong note resets; the right order opens the way down by the tablet and any vault seal) |
  | any | Floor modifiers (v374) | data/hollow.js MODIFIERS, from the floor's own roll (its shape and rocks are the same either way), never on a landmark or lair: dark, 5% of floors from 21 where the floor is not already dark (the crypts' light, 10 to 64 px); rich, 6% of floors, half the rocks (not a sealed pocket's) turned to copper above 41, iron to 80, gold below. Busy (v259) and treasure (v37) floors are unchanged. |
  | 121+ | The Deep (v373) | each floor borrows one of the six bands at random by floor and day (data/hollow.js deepFloor: its shape, look and mechanic, without its landmark or guardian); from floor 141 it adds darkness (the crypts' dark) or ice (4 to 7 patches of 6 to 16 tiles, systems/hollowGen.js freeze), never the one it already has; no landmarks or guardians (Stardew's Skull Cavern) |
  | 20 | The Rootgnawer | a charger boss, drawn twice as big: 90 health times the chargers' toughness 2 (180, about ten floor-20 beetles), 12 damage, 60 XP; calls 2 beetles at 66% and 33%, faster below 33%; loot chitin 3-5, copper 4-8, a geode half the time. The room is 28 x 19 (323). The ladder opens at (14, 14) when it falls; the first time its hoard: 5 copper bars, 3 geodes, 4 chitin, 3 ember bombs (Stardew by role: a treasure floor's chest). Beaten: floor 20 is a plain Rootways floor. |
  | 121+ | The Deep | | | planned (120h) |

- One rock per floor hides the ladder down. Checkpoints at floor 1 and every fifth floor reached.
- Slimes: health 3 + floor/3, damage 5 + floor/10 up to 13 (v365; was 6 + floor), count up to 8. Sword does 3 damage. Gel drops 75%, 1 or 2 (5g; v250, was 60%). Ore sells for little (stone 2g, copper 5g, iron 10g) but the bin keeps it for upgrades anyway.
- Player health 100, lost only in the mine, refilled by sleep. Fainting costs 15% of gold (max 500g) and leaves you at the entrance with half health.

### Neighbours

| Name | Who | Birthday | Loves | Likes | Dislikes | Hates | 3-heart reward |
|---|---|---|---|---|---|---|---|
| Ines | Beekeeper | Spring 20 | Pumpkin, meadow honey | Turnip, sunberry, melon, golden carp, egg, sunberry jam | Hollow quartz, coal | Sweet pepper | 5 pumpkin seeds |
| Bram | Retired carpenter, runs the carpentry in town | Autumn 6 | Radish, hardwood | Pumpkin, hollow cap, frost root, trout, pike, iron ore | Syrup, sugar | Meadow honey | +10 watering can capacity |
| Odile | Net mender who fishes the Wilds pond | Summer 9 | Dusk grayling, smoked grayling | Spotted dace, copper rudd, frost char, sweet pepper, wild thyme, cucumber | Frost kale, flour | Corn oil | 6 cucumber seeds |
| Tavi | Young mapmaker | Winter 17 | Rosehip, trail bun | Wood sorrel, fava bean, celeriac, melon, copper ore, egg | Cheese, butter | Mayonnaise | 5 fava bean seeds |
| Wren Fenn (v49) | Keeps Fenn's Provisions | Spring 4 | Tomato jam, fig wine | Tomato, corn, egg, flour, lettuce | Hollow quartz, raw slices | Frost root | none |
| Corvin (v49) | The smith at the Anvil | Summer 26 | Gold bar, flatbread supper | Iron, copper and umbrite bars, coal, ember quartz | Spring greens bowl, lettuce | Sunberry jam | none |
| Hob (v49) | Runs the Lantern | Autumn 15 | Persimmon wine, trout | Corn, wheat, sweet pepper, pike, cheese | Coral, sea urchin | Hollow cap | none |
| Doctor Maren (v49) | Runs the clinic | Winter 3 | Tidestone, thyme tea | Carrot, lettuce, spring greens bowl, trout, pear | Sugar, sugar biscuit | Ember eel | none |
| Warden Hale (v49) | Keeps the Wardens' Lodge | Spring 27 | Umbrite bar, skillet caps | Iron and gold ore, pike, ember quartz, quarry snack | Snow crocus, narcissus | Griddle cakes | none |
| Lio (v49) | Young fiddler, lives in a cottage on the town's north edge | Summer 2 | Honey cake, frost tear | Plum, pear, sugar biscuit, glade mint, sunberry | Coal, clam | Frost kale | none |
| Pell (v50) | Teacher, lives on the town's north edge | Autumn 24 | The Starlit Primer, persimmon | Pear, plum, sugar biscuit, thyme tea, violet | Coal, gel | Old boot, smoked carp | none |
| Juno (v50) | Mail carrier, lives on the town's north edge | Winter 22 | Triple thyme brew, trail bun | Thyme tea, egg, griddle cakes, fig, hazelnut | Stone, clam | Wet paper | none |
| Nell (v50) | Retired miner and gardener, south lane | Summer 14 | Pumpkin jam, heartstone | Carrot, beet, cheese, quartz, tidestone | Flatbread supper, triple thyme brew | Mayonnaise | none |
| Rook (v50) | Boatwright on the beach, south lane | Spring 12 | Bluefin, nectarine wine | Hardwood, wood, pilchard, sprat, coral | Lettuce, frost kale | Glass | none |
| Esme (v50) | Painter in the forest, south lane | Autumn 2 | Pear wine, violet | Morel, chanterelle, narcissus, snow crocus, dandelion | Coal, gold bar | Smoked minnow | none |
| Kit (v50) | Teenage tinkerer, south lane | Winter 8 | Ember quartz, flatbread supper | Copper and iron bars, quartz, sugar biscuit, cinder shard | Spring greens bowl, pumpkin pottage | Frost kale | none |

Outfits (v50): every villager wears a winter outfit (a warmer shirt, most with a hat), and some change for summer (Stardew 1.6's seasonal outfits). 134c: a wardrobe through the year (`data/wardrobe.js`): in summer short sleeves and sun hats, no scarves, knit hats or mittens (coats only for Doctor Maren's clinic coat and the Lamplighter); in winter everyone wears a coat, a cardigan or a scarf, most with a knit hat and mittens; cardigans and scarves for some in autumn. On a day off work clothes come off (Ines and Aurel on Sundays, Bram on Tuesdays, Wren on Wednesdays, Sabine at the hot spring on Sundays), and at a festival everyone's apron and overalls come off. 134d: out under the sky they dress for the weather (`RAINWEAR` in `data/wardrobe.js`): in rain an umbrella (a hood while their hands are busy), a raincoat with its hood up, a hood, or nothing for Odile, Corvin and Thorne; a scarf for everyone in snow; breath on winter days; a hand on a straw hat, cap, top hat or bucket hat in strong wind. Indoors they wear their normal clothes again.

Body language (134f, `data/bodyLanguage.js`): neighbours standing still (not at a doing) idle every 6 to 14 seconds: a look round, a stretch (6am to 10am), a yawn (9pm to 2am), a glance at a pocket watch (Wilmot most, then Sabine, Juno and a few others). They turn to a farmer within 2 tiles and wave the first time each day they see someone they have met within 4. Walking a round on a map with benches, each stop has a chance of their own (241; 0 to 65%, seeded) of a break on a free bench within 8 tiles for 18 to 32 seconds, never in rain or snow. Someone whose next tile you stand on walks round you, or waits up to 3 seconds when there is no way round. Still but alive (follow-up): standing still, everyone breathes, the head and shoulders sinking a pixel for about 40% of a breath that takes 3.4 to 4.6 seconds (each person their own, out of step); after 3 seconds still they shift their weight, the top rows a pixel to one side for 3 to 7 seconds, then the other or square, the feet never moving. More idles: a head scratch and rocking on the heels any time (Pip, Kit, Lio and Aldous more), a shiver on a cold hour out of doors, stamping the feet in snow, fanning the face on a sunny summer afternoon (11am to 5pm), and a yawn at any hour when tired. The arm idles are sheet poses (tools/sprites/person.py: scratch, fan, hug, two frames each, swapped while they play); a yawn draws the mouth between the cheeks with lid lines and tips the head back a pixel; rocking lifts all but the feet; a stamp uses the walking frames' lifted foot facing you or away, and rises on the toes from the side. You do the same: breathing and the weight shift as soon as you stop, and from 9 seconds standing with nothing on the go an idle every 7 to 13 seconds (no look, your glances already do that; a yawn when below 25% energy). Looks only.

Moving in the weather (134e, `data/weatherMoves.js`): walking pace is ×1.25 in rain, ×1.5 in a storm, ×0.8 in snow and ×0.85 from 6pm on a sunny day, times the person (241, `data/personality.js`: ×0.85 for the elders to ×1.3 for Pip); walking late to a place they stand at, nobody walks slower than ×1. Walking a round out of doors, each stop has a 60% chance (seeded) in rain or a storm, or 40% on a summer afternoon from noon to 4pm, of 14 to 26 seconds under the nearest tree within 8 tiles; a bench break (134f) is tried after that, never in rain or snow. Pip and Kit splash every 2.4 seconds walking in rain, and Pip now goes out on rain days. On a snow day the two throw a snowball at each other every 6 to 12 seconds when within 6 tiles on the map you are on, and Pip throws one at you once a day within 4. The morning after a storm (G.S.lastWeather), seven neighbours sweep beside their door from 7am to 8am, unless that day is wet. Looks only: nothing earns, costs or saves but yesterday's weather.

The village in the weather (134j, `data/villageWeather.js`): washing on the lines 8am to 7pm on sun or mist days, in otherwise. Shutters on cottages and the lodge in storms. Puddles on 4 in 100 path tiles (village, town, farm, beach) while it rains and until noon after, not in winter. Chimney smoke (v302's) only while a cottage's owner is home, 7 puffs instead of 4 and darker on a cold hour (winter or snow all day; spring and autumn before 10 and from 5pm). Nell and Hester water their gardens before 10 on a dry morning (sun after a dry day, not winter). Wet afternoons, 2 to 5pm: Bram, Rook, Tavi, Hester and Wilmot at the Lantern when nothing else fills the hours. Drawn only: nothing saved, earned or spent. Not done: market stall awnings (the green's stalls are not on the maps now).

Personalities (241, `data/personality.js`): every neighbour has one entry: a few words for who they are (shown on the Neighbours page), a manner (warm, gruff, lively or proper: how they remark on you being soaked, tired, early or late), a walking pace, how long they pause at a stop (1 to 3 seconds for Juno, 6 to 11 for Thorne), how often they sit, how readily they stop to talk, a lean to good or bad moods, and their own words for a good mood, a bad one and the morning after a festival. Looks and words only.

Rounds and your farm (241, `data/schedules.js` CALLS; 244, `data/stops.js`): no two neighbours walk the same round. Nobody walks one on your farm. Five call there for a reason, 30 minutes each, standing on the lane by the way in: Juno with the post at 9:00 (not Sundays), and at 14:00 Ines (Monday, Thursday), Bram (Tuesday), Odile (Wednesday, Saturday) or Tavi (Friday). They set off an hour ahead, so they may stand there a little before the hour. Everyone else goes between the village, the Wilds and the forest by a road round the back (systems/routes.js), so nobody crosses your field. Over a week the farm had a neighbour on it 365 minutes a day before (164 in the field) and 65 now (none in the field), measured on the small farm. Counterpart: Stardew's villagers do not walk your farm at all outside scenes; ours keep a short call. A neighbour you marry still lives there.

A round's stops (244, `data/stops.js`): 148 stops, each one neighbour's alone, 3 to 6 to a round. A day's walk is 3 of them, never the same 3 two days running, some only in season (Ines's flower beds). At a stop they turn to what they came for, hold what it takes, stay 1.6 times their usual pause, and tell you what they are doing: always on a second talk there, half the time on the first.

Their stories (244, `data/stories.js`): something going on in each life, in five parts, at 1, 2, 4, 6 and 8 hearts and at least 5 days apart. A part that is due comes on the day's first talk when nothing else is on their mind, and always on the second. Once it is told they mention it now and then, and so does a friend who was part of it. Words only: no points, no items. Counterpart: Stardew's dialogue that changes with hearts; the slow story is ours.

Your part in their stories (248, `data/storyTurns.js`): at one point in each story something is missing (a jar for Wren's window, a stone for Tavi, an egg for Thorne's fox). They say so once, on a talk of its own, before the part that would close the window, and that part then waits at least 5 days. The Neighbours page says "Looking for ..." and the gift list puts what fits at the top. Any one of the items does. It is the day's gift and counts as liked at the least (45), more if it is loved; the taste you learn is their real one. After that the last part, what they say about it later and what their friend says are other lines. Miss it and the story ends as it always did. Each neighbour also notices one thing you did that touches their story (a bee box for Ines, a fifth notice answered for Sabine), once, whenever it is true. Counterpart: Stardew's villager requests by gift, without the money.

How thick it comes (250, `ASK`): in the whole valley, at most one new request every 2 days and never while 3 of the last 14 days' are waiting; one neighbour a day speaks of something you did. Talking to everyone daily, the 30 requests spread over days 6 to 66, at most 3 open (before: days 6 to 16, up to 14 on one day and 30 open). A story does not end while you carry what it needs, for up to 14 days after they asked. The friend who was part of it says so on the first quiet talk after the ending (before: a month or more later, by chance).

What they say, and how often it comes round (244): on a second talk, 60% of the time, something about where they are (`data/placeTalk.js`: at work, at the Lantern); small talk they have told you in their last 30 lines is passed over (`systems/said.js`, saved on their record); friends also hear what a neighbour tells anybody. Talking to everyone twice a day for 56 days, the first repeated line comes on day 15 (day 4 before) and 32% of all lines are repeats (44% before). A bouquet and a pendant are answered in each candidate's own words (`data/romance.js` ANSWERS), and a question anyone may ask in the neighbour's manner.

General chat and rain (246, `data/voices.js` more[0] and rain): twelve lines each for a stranger, five or more each for a rainy day, and a rain line said lately is passed over like the rest. Talking to everyone twice a day for 56 days, the earliest any neighbour repeats a line is day 15 (day 5 before), 0.1% of lines are ones heard in the last week (5.2% before), and 26% are repeats of any age (32% before).

What they notice about you (180g, 241): each trait, background and favourite is one neighbour's to remark on (`data/persona.js` who), 1 day in 5.

Moods (134i, `data/moods.js`): each neighbour's mood for the day, seeded by the date: weights bright 2, fine 6, low 1.5, plus the weather (sun +1 bright; rain +1.5 low, storm +3 low; snow +0.5 each) and their own life (+4 to bright or low in a weather that lifts or lowers them, with their own line; 15 neighbours). Over a year about 55% fine, 27% bright, 18% low. Bright: pace x1.1, a happy hello, a higher voice, a happy emote about every 70 s on your map. Low: pace x0.9, a sigh hello and about every 50 s, a lower, slower voice. Tired (x0.85, slower and lower voice): everyone until noon the morning after a festival, and Maren in a cold snap (winter, snow today and yesterday). Wild (x1.3): Pip and Kit on a fresh snow. Half the time a mood that is not fine leads their first talk with a sentence about it. Ill: in a cold snap, 35% of days one of 12 neighbours who keep no counter is home all day (pace x0.8, a glum voice); Maren stands at their door 3 to 4pm. Ill or run off their feet, they say so first on the day's first talk, before anything they notice about you. Looks and words only: no hearts or prices change, nothing is saved. Counterpart: none in Stardew's numbers.

Conversations (134h, `data/conversations.js`): on the day's first talk, 20% of the time (seeded by the day), a neighbour you have met before asks one of their questions, at most once in 7 days each, and each question once ever: 6 anyone may ask (each neighbour in their own words: no two ask the same sentence), one only they ask (each neighbour has their own), and for some one their trade shares (7 to 8 each). Talking to someone every day, their last question comes about a year and a half in (median 167 days). Not from partners or spouses, and not on a talk that already has something to say (a topic: a birthday, news, the weather, the festival). Replies: kind +10 points (a heart is 100, a first talk 20), plain 0, curt -5; every question has a kind reply. Counterpart: Stardew's question dialogues (+10 to +50 on a 250-point heart), refitted. The answer is brought up once, 2 to 14 days later, on a first talk when its moment fits (rain, before 7:30, tired, holding a rod or pick, its season). Noticing you, 50% of first talks: soaked (rain, outdoors), tired (under 25% energy), early (before 7:30), late (from 10pm), new clothes (2 days after you put a piece on, once each), the tool or item in hand; a sentence before their line. Saved: G.S.talks (answers, the last outfit seen).

Neighbours talking (134g, `data/neighbourTalk.js`), on the maps a farmer is on: two friends (data/friends.js) walking within 2 tiles of each other stop and chat 7 to 11 seconds (as often as the two are sociable: 241, then not again for 5 minutes), a topic bubble every 1.7 seconds, taking turns. Topics by weight: the weather 3, food 1, you 1, yesterday's news about you 4 (a wedding, a festival prize, a museum donation, a favour, 1,000g shipped, a skill level), a festival today or tomorrow 4. Within 2 tiles you read the speaker's line. Anyone else passing within 2 tiles says hello (as often again, once a day for each two). Weekdays 3 to 4pm Kit chases Pip round the green (a `with` block, a laugh at each catch). In light rain, not a storm, a walk with a friend goes ahead when the one in front carries an umbrella (data/schedules.js sharedWalks): the friend walks beside them under it, rain gear off. Looks only: nothing saved or earned.

Meetings (247, `data/meetings.js`): 23 pairs (every friendship, with Hob and Lio, Sabine and Emmet, Ysolde and Ferran) meet at a set hour once a week, Rook and Garrow twice, for an hour to an hour and a half. They set off 30 to 60 minutes ahead. Within 4 tiles you hear one conversation from the top, once a day, a line at a time (1.5 seconds and 0.05 for each letter); each pair has three (Rook and Garrow four), in turn. If the hour ends first they finish it. Talk to one of them and they tell you what it is about, then pick it up again. Until you are near they show a picture bubble now and then. Called off on a festival, when one of them is ill, out on a house call or married to you, and outdoors in the rain unless both go out in it anyway (Kit, Pip, Ferran, Juno). Counterpart: Stardew villagers stand together on set days; the overheard conversations are ours. Looks only: nothing saved or earned.

Universal tastes (v48, after a neighbour's own lists; Stardew's): everyone loves starstone; gems, artisan goods (not oil, flour or sugar) and tree fruit are liked; ores, coal, cinder, stone, wood, hardwood, fiber and gel are disliked; trash is hated. Everything else is neutral.

Points: talk 20/day, gift 80 loved, 45 liked, 20 neutral, -20 disliked, -40 hated (v48, Stardew's; 1 gift/day; friendship never drops below 0). On a neighbour's birthday a gift counts eight times, loss or gain (Stardew's x8); the morning notice and the neighbours panel say whose birthday it is. 100 points per heart, 10 hearts max. Dialogue changes at 2 and 5 hearts.

Homes and routines (v76, data/homes.js and data/schedules.js). Every neighbour starts the day at home and walks back there at the end of it, finding their own way around anything solid (keeping to paths over grass) and through map edges and doors; they set off 30 minutes early when their next place is on another map. Loading mid-day puts them where the hour has them.

| Neighbour | Home | Routine (rest day) |
|---|---|---|
| Ines | Village, north row, first cottage | Hives in the Wilds meadow 7:00 to 11:00, lunch at home, the village's flowers to 18:00 (Sunday: the flowers, then the beach). Calls at your farm Mondays and Thursdays at 14:00 |
| Bram | Village, north row, second | The carpentry counter 9:00 to 17:00, outside the Lantern to 19:00 (Tuesday, the shop's closing day: round the benches and beams he built, calling at your farm at 14:00) |
| Odile | Village, north row, third | The Wilds pond at dawn 6:00 to 10:00, the village's quiet south side and its pond to 14:00, mending nets on the pier to 18:00 (Friday: the pond, then the south side). Calls at your farm Wednesdays and Saturdays at 14:00 |
| Tavi | Village, north row, fourth | Mon, Wed, Fri: the village lanes, the village's east side, the forest (calling at your farm on Friday at 14:00). Tue, Thu, Sat: the town lanes, the beach, the village at dusk (Sunday: the village, corner to corner) |
| Wren | Over the store | The store counter 9:00 to 17:00, dropping parcels in the village to 19:00, the Lantern to 21:00 (Wednesday: orders door to door, then the beach) |
| Corvin | Behind the Anvil (v159: at the east edge of town) | The anvil 9:00 to 16:00, cooling off along the top of town to 17:00, the Lantern to 20:00 |
| Hob | Over the Lantern | Errands in the village 9:00 to 11:00, the Lantern from noon to midnight |
| Maren | Over the clinic | A walk 8:00, the clinic 9:00 to 15:00, house calls at Bram's, Nell's, Hester's and Rook's doors to 18:00, the Lantern to 21:00 |
| Hale | The lodge | Looking for tracks by the old mine mouth 6:30 to 8:00, the lodge 8:00 to 18:00, the Lantern to 21:00 |
| Lio | Town, north edge | Fiddling by the fountain 10:00 to 13:00, the town lane and the park's bandstand (205) to 17:00, outside the Lantern to 22:00 |
| Pell | Town, north edge | The town hall school 9:00 to 15:00, the notices, the pens and the green to 18:00, the Lantern to 21:00 (Saturday: the forest, then the town) |
| Juno | Town, north edge | Mail: every village door 6:30 to 11:00, yours at 9:00 (not Sundays), the town's doors to 17:00, the Lantern to 21:00 |
| Nell | Village, the lower lane, west (v159) | Her garden 7:00 to 10:30, the old mine mouth in the Wilds to 15:00, a seat by the square to 19:00 |
| Rook | Village, the lower lane, by the beach path (v159) | The beach and the pier 8:00 to 17:00, the Lantern to 21:00 |
| Esme | Village, the east road (v159) | Painting in the forest 9:00 to 16:00, three places the evening light lands in the village to 19:00, the shore at dusk to 21:00 |
| Kit | Village, the east road (v159) | By the Anvil 8:00 to 12:00, laps of the village's roads (the test lane) to 17:00, outside home to 21:00 (Saturday: the beach) |
| Garrow (v161) | Over the mere's boathouse | Lines out from the dock 6:00 to 8:30, the boathouse counter 9:00 to 17:00 (bait and tackle; shut Thursdays: the dock, lunch at the Lantern, the village pond), the Lantern with Rook 18:00 to 21:00 |
| Ysolde (v161) | The mere, west plot | Cutting reeds on the north shore 7:00 to 10:00, weaving on her step to 12:00, lunch at home, the town's park (205) 13:00 to 15:00, selling baskets at the edge of the square to 18:00 (Sundays with Esme); Mondays and Thursdays evenings at Nell's |
| Thorne (v178) | A hut on Cragmoor's east shelf | Foraging the mountain 6:00 to 12:00, carving by his hut 13:00 to 17:00; Wednesdays outside the Wardens' Lodge with Hale, Saturdays to town |
| Sabine (v178) | The railway halt house, with Emmet | Sweeping the platform 6:00 to 7:00, the halt to 17:00 (Sundays the hot spring); the Lantern Tuesdays and Fridays |
| Emmet (v178) | The same house | Along the line 8:00 to 12:00, Kit's on Tuesdays and Thursdays or the Anvil 13:00 to 16:00; Saturdays the Lantern |
| Aldous (v175) | Over the museum | The old stones in the town's kerbs 7:00 to 8:00, the museum's desk 8:00 to 18:00 every day, the Lantern 18:00 to 21:00 |
| Hester (v175) | The village's south-west cottage, with Wilmot | Her roses 7:00 to 9:00, the almanac on the green to 11:00, lunch at home, Pell's lessons on Mondays and Thursdays (the almanac's readings round the village otherwise) 13:00 to 15:00, Nell's garden to 17:00; Sundays with Wilmot at the town hall clock |
| Wilmot (v175) | The same cottage | Every clock in town 8:00 to 10:00, the Anvil with Corvin (Kit's on Tuesdays and Fridays) to 12:00, a nap on the green 14:00 to 17:00; Sundays 10:00 to 12:00 winding the town hall clock |
| Tamsin (v166) | Her ranch on the village's east road | The pens 5:30 to 8:30, the Ranch Supply counter 9:00 to 16:00, the pens to dusk (Saturdays the Lantern 18:00 to 21:00); Mondays the ranch all day, Tuesdays lunch at the Lantern, then milk round the village |
| Aurel (v166) | The town cottage on the south side, with Bryn and Pip | His wall on the village's lower lane or the town's, alternate days, 7:30 to 17:00 with lunch at the Lantern; the square's paving, looking for cracks; Fridays the Lantern; in the rain by Corvin's forge |
| Bryn (v166) | The same cottage | The clinic beside Maren 9:00 to 15:00, then on the green watching Pip 16:00 to 18:00; Saturdays the town green's stalls in the morning |
| Pip (v166) | The same cottage | School in the town hall 9:00 to 14:00 (not Saturdays), the green to 18:00, home by six; Sundays all three walk the beach |
| Ferran (v161) | The mere, east plot | Eel traps on the east shore 5:30 to 9:00, Rook's shed on the beach to 12:00, lunch at the Lantern, the Wilds pond with Odile Tuesdays and Fridays, racing Kit on the east road 16:00 to 18:00 (the Lantern Saturdays); out in the rain |
| The Lamplighter | A corner of the sewer | By the ladder 18:00 to midnight, then counting lamps along the channels to 2:00 |

Rest days are counted from Monday: (day - 1) % 7, 0 = Monday. Festival days (v145): everyone walks to the square for the festival's hours (the Lamplighter stays below), then home. Lio fiddles by the fountain all day, Hob stirs the soup at the Potluck and keeps the stall at Frostlight, Kit runs round the village during the Egg Hunt; everyone else moves between places in the square (chat pairs, the fountain rim, the table sides, the notices, the ring round the ribbon pole on dance day), 40 to 110 minutes at each, never two on a tile. Anywhere, two neighbours standing side by side turn to each other and talk (a "..." bubble). How neighbour changes are made: docs/NPC_LIFE.md. Rain days (v146, Stardew's rain schedules): in rain or a storm every block outdoors goes to shelter instead: home for Ines, Bram, Tavi, Rook and Hob; the Lantern for Odile, Esme, Nell, Wren, Pell and Lio; the clinic till 18:00 for Maren. Juno and Kit go out anyway; a spouse stays in. Each neighbour has a rain line. Doing, not standing (v147): where they stop, each neighbour has something in hand or beside them for what they do there (data/doings.js): Odile's rod and nets, Esme's easel and sketchbook, Corvin's hammer, Bram's saw, Wren's ledger, Hob's mug and cloth, Pell's and Hale's books, Lio's fiddle, Nell's trowel, Rook's brush, Tavi's map, Ines's bees, Maren's bag, Kit's wrench, the Lamplighter's lantern; Juno's satchel all day. Meals and errands (v148): whoever is out at noon has lunch 12:00 to 13:00, at home (Ines, Tavi, Kit) or at the Lantern (Odile, Nell, Lio, Juno, Rook) when they are in the village or the town at 11:30, else a packed lunch where they are (v154); keepers eat at work. Shoppers stop at Fenn's for 30 minutes between 15:00 and 17:00 on two weekdays each (Bram on his Tuesday rest day), never Wednesday, each at their own time and aisle. Friends (v149, data/friends.js): Ines and Nell, Odile and Esme, Tavi and Kit, Wren and Rook, Pell and Juno. Ines visits Nell's cottage Tuesday and Friday 19:00 to 21:00; on Sundays Nell follows Ines on the shore 13:00 to 15:00 and Kit follows Tavi's village round 13:00 to 16:00; Odile joins Esme on the beach Friday 19:00 to 21:00; Wren and Rook, Pell and Juno share Lantern tables in the evening (Wren at the Lantern 19:00 to 21:00). At festivals a place beside a friend is 12 times as likely as an empty corner (beside anyone else 3 times). Variety (v150, seeded by the date, outdoor blocks only): the first block may start up to 40 minutes later, the last may end up to 30 minutes either way, walking rounds start from another spot or run backwards, and on about 2 days in 7 a 45-minute detour to a favourite place is cut into the longest outdoor block (twelve neighbours have one). Mornings and evenings (v151): on a festival day Bram (saw) and Corvin (hammer) set the square up 90 minutes before opening, Hob arrives 90 minutes early and Lio 60; at closing each mingler lingers 0 to 40 minutes, friends leave at the same moment and the second follows the first home for up to 15 minutes. A cottage's windows are lit after dusk only while its owner is inside (and still go dark at bedtime). Talking about the day (v152, systems/topics.js): the first talk line, most pressing first: their own birthday; another neighbour's birthday (a friend names a loved gift); the festival tomorrow (its intro); the first day of a season; rain or storm (their rain line); snow; on about 1 day in 3 a line about their friend; otherwise their usual line. A festival's own line comes first; partners and spouses keep their own. What you did (v153, systems/news.js, G.S.news): after birthdays, a line about yesterday: your wedding or a festival's top prize (everyone), a quest you did for the speaker (their thanks); half of them (a different half each day) also mention a museum gift, a quest for their friend, 1,500g or more shipped (a good early summer day on Stardew's scale), or a skill level. A spouse lives in the farmhouse (indoors in the morning and evening, the yard 10:00 to 17:00).

Buildings (v98): every building whose door used to open a menu has an inside, laid out like the cottages: Fenn's Provisions, the Anvil, Bram's Carpentry, the Lantern, the clinic, the museum, Tamsin's Ranch Supply, the town hall (the clerk's office and Pell's schoolroom), the picture house, the Wardens' Lodge, the Oasis, the casino, the coop and the barn. The door goes in during the same hours as before (or gives the same note when shut); inside, the counter (the coop's and barn's hoppers) opens the old dialog. Wren, Corvin, Bram, Hob, Maren and Hale work behind their counters and Pell teaches in the schoolroom; staff who are not villagers (the curator, Tamsin, Salma, the clerk, the usher, the casino's cashier and dealers) stand behind theirs while open. The regulars spend the evening inside the Lantern, Lio on its stage. Fainting wakes you in the clinic's ward. 421: a place open after dark has lights of its own; the Oasis has two wall lanterns and a candle.

Cottages (v76): all eleven cottages can be entered from the front (the middle of the bottom row), 8:00 to 20:00 (Stardew's door hours), or at any hour with 2 hearts for the person who lives there. Shut during festival hours. Inside (v97): each cottage is a whole house laid out for the person who lives there: several rooms with their own wallpaper and floors, furniture at its real size and placed the way a home is used (beds against walls with a nightstand, chairs facing tables, seating around a hearth or a rug, kitchens along a wall under windows), and their trade and tastes in everything (Ines's honey room, Bram's workshop you enter through, Odile's nets, Tavi's maps, Nell's seedlings and cold miner's lamp, Rook's boat shop, Esme's studio, Kit's scrap, Lio's music room, Pell's books, Juno's sorting cubbies). Facing any piece, on the floor or on a wall, gives its own line. Windows go dusky and dark with the hour. The owner is home at their spot at night and before they go out. Shopkeepers live over their shops, Hale at the lodge and the Lamplighter in the sewer: no inside to visit, so they are out of sight while home.

From outside (roadmap 271) each house is its owner's: a straw hive, a boat turned over, a red barn, a railway halt and so on, eighteen in all (art/buildings/). So have the shops and public buildings (303), eleven in all, and the town hall has another for the rival route. Homes of more than one have a bed for each couple; Pip has their own room.

The social menu (v48, F or a click on the neighbours panel): hearts, role, birthday, whether you talked and gave a gift today, and every taste you have learned by giving gifts.

Mail (v48, data/mail.js): letters arrive in the morning and wait in the mailbox on the farmhouse front (its flag is up). Bram's welcome (new farms only), Fenn's notice at the start of each season, and each neighbour writes at 4 and 7 hearts with a gift: Ines 3 honey and a honey cake, Bram 10 hardwood and 2 quarry snacks, Odile 20 bait and a wrapped fish, Tavi 2 glade mint and 2 trail buns (Stardew's neighbours mail gifts as friendship grows).

Dating (v51, data/romance.js; Stardew's rules): Ines, Odile, Tavi, Esme, Rook, Pell, Juno and Corvin are marriage candidates. A single candidate's friendship stops at 8 hearts (points already above 8 hearts from before v51 are kept) until you give them a bouquet (200g at the general store once anyone is at 8 hearts), which starts dating: hearts 9 and 10 open, they talk like a partner, and a 10-heart scene plays. You can date several at once, but a gift to one partner costs each other partner 20 points. 462: a yes to the pendant ends the others: they are friends again, at 8 hearts at most, and while you are engaged or married nobody else takes a bouquet (a roommate is not a promise). Farms already married with other partners keep them until they propose again. Bram, Nell, Hale and the shopkeepers other than Corvin are friends only. New heart scenes: 2 and 6 hearts for Esme, Rook, Pell, Juno and Corvin, and 10 hearts (while dating) for all five plus Ines, Odile and Tavi.

Marriage (v52, Stardew's rules): on rainy days an old boatman sits at the end of the beach pier and sells the sea-glass pendant (5,000g; Stardew's Mermaid's Pendant from the Old Mariner). Give it to the person you are dating at 10 hearts, once the farmhouse has its first upgrade, and they say yes; the wedding is three days later, or on the first day after that with no festival (461), and they move into the farmhouse. A spouse can reach 14 hearts and has a 14-heart scene, talks like family, spends mornings and evenings in the farmhouse and the day in the yard, and each morning has a 40% chance to do one chore: water every crop on the farm (not on rainy days), add a night's feed for the coop, fill the pet's bowl, or leave breakfast in your bag (pan egg, farm omelette, griddle cakes or crisp turnip cakes). Gifts to other candidates cost your spouse 20 points.

What a partner says (460, data/partnerTalk.js): half the talks of a day, the first two, are one of their lines as your partner (8 dating, 10 married, and 2 each for a baby on the way, a baby and a bigger child), none repeated while you have heard it in their last 30; the rest is what they say to any friend, without the lines only a visitor or neighbour would say (APART). Married neighbours ask no getting-to-know-you questions.

Family (v53, data/family.js; Stardew's rules): married (not a roommate) with 10+ hearts and the nursery (the second farmhouse upgrade), your spouse has a 5% chance each morning to ask about a child at bedtime. Say yes and a baby is born 14 days later; you name it. Up to two children: a baby in the crib, a crawler from 13 days, a toddler from 27 days. Hug each child once a day. 463: from 8 pm children out of the crib sleep in beds of their own, where the day's hug is a tuck in, and your spouse from 10 pm. The farmhouse makes the beds up by itself, on free floor only (data/homes.js HOUSE_BEDS): with no free place they have none and stay up. The divorce asks for a second press. Divorce costs 50,000g at the new town hall on the town's north edge (9:00 to 17:00): your spouse moves out and their friendship drops to 0; the children stay with you (Stardew: 50,000g at the mayor's; there the children leave).

The roommate (v53): the Lamplighter, the sewer trader, is now a villager (no quests, no festivals; Winter 1 birthday) who stands by his counter after dark. At 10 hearts he sells a shadow lantern (200,000g; Stardew's void ghost pendant from Krobus). Give it to him and he moves into the farmhouse in three days: he lives and helps like a spouse, reaches 14 hearts, but there is no romance and no children. 137f: at 14 hearts he has his own scene, played on the farmhouse porch (a lantern by the door, the first lamp he has lit above ground; Stardew's Krobus has a 14-heart roommate scene), paying 120 or 80 points like the spouses'.

Heart scenes (data/scenes.js): the first talk after reaching 4 and 8 hearts plays a scene with two choices. The warmer choice gives 60 points at 4 hearts and 80 at 8; the other gives 25 and 50. Scenes: Ines, a swarm in the hedge and the honey ledger; Bram, the bin hinge and the old porch plans; Odile, mending nets at dawn and the boat south; Tavi, a runaway map page and the finished map. v245 (roadmap 84f): for Ines, Bram, Odile and Tavi (v246: and Esme, Rook and Pell; v247: and Juno and Corvin, so every neighbour) they play out on the map (systems/heartScenes.js): where the words set them (data/scenes.js HEART_STAGES), else at their front door; the same lines, choices and points; skipping stops at the choice, and Use answers only once the choice has been up half a second.

v323 (roadmap 113): neighbours with more to say, the marriage candidates first, one a release (Ines in 113a). A candidate written up to it has a heart scene at every step from 2 to 10 hearts (the warmer choice: 40, 60, 70, 80 at 2, 4, 6, 8), close lines from 8 hearts that join the 5+ pool, several season lines and rain lines (one a day), and lines about their own places, said now and then when you meet them there (a third of the days with nothing more pressing). A farm already past a new scene's hearts sees it on a later talk, one scene a talk, as with any scene not yet seen.

### The town and its shops (v46)

Hollowmere Town, up a lane from the village's north edge (10, 0). The farm's stall and workbench now only point the way. Hours and closing days are Stardew's for the same roles; every shop shuts on a festival day. The 1st of each season is a Monday; the HUD shows the weekday.

| Shop | Keeper | Sells | Hours | Shut | Stardew |
|---|---|---|---|---|---|
| Fenn's Provisions | Wren Fenn | seeds, farm supplies, bait, saplings, pet hats (the old seed stall; its recipes moved to the tavern in v47) | 9:00 to 17:00 | Wednesdays | Pierre's: 9 to 5, shut Wednesdays |
| The Anvil | Corvin | tool upgrades, cracking geodes, coal | 9:00 to 16:00 | never | Clint's: 9 to 4 |
| Bram's Carpentry | Bram | the farmhouse, buildings and their upgrades, moving buildings, renovations, wood and stone; orders by phone while open (v47) | 9:00 to 17:00 | Tuesdays | Robin's: 9 to 5, shut Tuesdays; takes calls |
| The Lantern (v47) | Hob | menu: spring greens bowl 220g, hearth bread 120g, flatbread supper 600g, thyme tea 300g; a dish of the day off the cooking show; recipes: corn flatcake 100g, raw slices 150g, skillet caps 250g, triple thyme brew 5,000g (moved from the stall) | 12:00 to midnight | never | the Saloon: dishes at twice their sell price, a dish of the day, Gus's recipes |
| Hollowmere Clinic (v47) | Doctor Maren | energy tonic 1,000g: +500 energy, +225 health (sells for 250g) | 9:00 to 15:00 | never | Harvey's: energy tonic 1,000g |

Buildings ordered in town are placed on the farm: walk home and face the spot (Escape stops). Prices are unchanged.

- The phone (v47), on the farmhouse wall above the bed corner: every shop's hours and closing days and whether it is open now, tomorrow's weather, and Bram's carpentry dialog while it is open (Stardew's phone: shop hours, the weather line, Robin's orders).
- Fainting (v47): you come to at the clinic in town and pay the doctor's bill, 15% of your gold up to 1,000g (Stardew's Harvey: up to 1,000g). Before v47 you lost up to 500g and woke at the Hollow's mouth or your door.

### Upgrades and buildings (the smithy and the carpentry)

| Purchase | Gold | Materials | Effect |
|---|---|---|---|
| Copper can | 2000 | 5 copper bars | Holds 55 |
| Steel can | 5000 | 5 iron bars | Holds 70 |
| Wide hoe | 2000 | 5 copper bars | Tills 3 tiles for 3 energy |
| Copper axe | 2000 | 5 copper bars | Chops twice as fast; splits large stumps |
| Ashwood rod | 1800 | none | Green zone +14 px |
| Extended farmhouse | 10000 | 150 stone | Max energy 300, adds the kitchen |
| Hillside manor | 50000 | 200 stone, 10 iron bars | Max energy 340, adds the nursery |
| Manor with cellar | 100000 | none | Adds the cellar (Stardew: 100,000g) |
| Chicken coop | 4000 | 150 stone | Up to 4 chickens at 800g |
| Barn | 6000 | 250 stone, 2 copper bars | Up to 4 cows (1500g) or goats (4000g) |
| Greenhouse | 35000 | none | 126 beds; any crop, any season |
| Stable | 10000 | 100 wood, 5 iron bars | A horse: ride at 1.6 x walking speed, H to whistle |
| Big coop | 10000 | 400 wood, 150 stone | Room for 8; ducks (Stardew's price) |
| Deluxe coop | 20000 | 500 wood, 200 stone | Room for 12; rabbits |
| Big barn | 12000 | 450 wood, 200 stone | Room for 8 |
| Deluxe barn | 25000 | 550 wood, 300 stone | Room for 12; sheep and pigs |


Chickens: each eats 1 feed a night (50g, bought at the coop). A fed chicken petted that day lays one egg (50g) next morning, collected at the coop.

### Barn

- Built overnight by the west fence (footprint 2,11 to 5,12; yard 2,13 to 8,14). Holds 4 animals in any mix.
- Each night every animal eats 1 hay (50g, bought at the barn). An animal that was fed and petted that day gives milk next morning, collected at the barn. No hay: no milk, and the morning report says so.
- Cow: milk 125g. Goat: goat milk 225g.
- Per animal per day with hay: cow 75g net, goat 175g net; with a churn or vat, 180g and 350g.

### Livestock (v28)

Animals and products follow Stardew by role. Every animal eats 1 feed (coop) or 1 hay (barn) a night, or grazes a grass tuft in its yard instead outside winter and rain. A fed animal petted on the day its product is due gives it the next morning. 137e: on those same wet and winter days the animals stay in, wandering the coop or barn floor (its open floor, never the tile inside the door), where they are petted; Stardew keeps them in on rainy days and all winter. Facing one shows "Pet" and its name. The pet keeps to the porch under the eaves on a wet day (data/pets.js PET.porch; Stardew's pets go inside) and, the first time you are on the farm each day before 10 am, runs up to you and shows a heart (PET.greet).

| Animal | Home, level | Cost | Product (every) | Notes |
|---|---|---|---|---|
| Chicken | Coop | 800 | Egg 50g (1 night) | |
| Duck | Big coop | 1,200 | Duck egg 95g (2) | Sometimes a duck feather (250g) instead |
| Rabbit | Deluxe coop | 8,000 | Wool 340g (4) | Sometimes a lucky paw (565g) instead |
| Mossback | Coop, hatched | none | Mossback egg 350g (7) | Stardew role: the dinosaur |
| Cow | Barn | 1,500 | Milk 125g (1) | Needs the milk pail |
| Goat | Barn | 4,000 | Goat milk 225g (1) | Needs the milk pail; daily as before v28 (Stardew: every 2) |
| Sheep | Deluxe barn | 8,000 | Wool 340g (3) | Needs the shears |
| Pig | Deluxe barn | 16,000 | Truffle 625g (1) | Only outside winter and rain |
| Strider | Barn, hatched | none | Strider egg 600g (7) | Stardew role: the ostrich |

- Milk pail and shears: 1,000g each at the barn, bought once. Barns built before v28 come with the pail.
- Auto-petters (149, Stardew 1.6's Auto-Petter): 50,000g each at Tamsin's Ranch Supply, one for the coop and one for the barn, once the building stands. From the next morning on, every morning each animal inside that is not yet petted is petted by the machine: it counts as petted for its product and keeps its friendship from falling, and gives half a pet's friendship. Petting it by hand that day still gives the other half.
- Friendship: petting gives 15 (of 1,000), a day without loses 10 minus friendship / 200, a hungry night loses 20. Five hearts at 1,000. Quality chance is Stardew's: friendship / 1000 minus (1 minus mood / 225), half of it prime; the ranching skill roll still applies, whichever is better. Mood: 200 fed and petted, 100 fed only, plus 40 for grazing.
- Deluxe products (feather, paw) need friendship 200 or more; chance (friendship + mood) / 5000.
- Grass: grass starter 100g at the seed stall (slot 7). A tuft spreads to a free neighbour 10% of nights (up to 40 on the farm), never in winter. It is walkable, and rustles as you walk into it (the blades lean away from your step and spring back over 0.7 s, with a soft brush; Stardew's long grass shakes the same way). A new farm starts with 10 tufts in the yards. Cutting a tuft with any clearing tool gives 1 hay half the time while a silo stands on the farm.
- Silo: 100g, 110 stone, 5 copper bars (Stardew: 100g, 100 stone, 10 clay, 5 copper bars).
- Incubator: 50 wood, 50 stone, 2 iron bars (Stardew's ostrich incubator, materials substituted). Egg or duck egg 9 nights, Mossback egg 12, Strider egg 15. The animal moves in only if its home has room and the right level.
- Mossback and Strider eggs come from rocks in the Hollow: 0.1% and 0.3% a rock.
- Machines: the egg press takes duck eggs (duck egg spread 375g) and Mossback eggs (Mossback spread 800g); the loom takes 1 wool for a cloth; the oil press turns a truffle into truffle oil (1,065g).

### Crafting (C key; costs gold plus materials)

v101: once you can make more than one, the menu adds ×5 and All (as many as your gold and materials allow). Each costs the same per item as crafting one at a time.

| Object | Gold | Materials | Effect |
|---|---|---|---|
| Copper sprinkler | 75 | 1 copper bar, 5 stone | Waters the 4 tiles next to it every morning |
| Iron sprinkler | 200 | 1 iron bar, 1 copper bar | Waters the 8 tiles around it every morning |
| Steel sprinkler | 900 | 1 iron bar, 5 slime gel | Waters the 24 tiles in a 5 by 5 square every morning |
| Brine crock | 500 | 30 stone, 1 copper bar | Any crop or forage item -> jarred version in 3 nights |
| Butter churn | 400 | 1 copper bar | Milk -> butter (230g) overnight |
| Cheese vat | 600 | 1 iron bar | Goat milk -> soft cheese (400g) overnight |
| Frost lantern | 350 | Frostlight Market only | Decoration, lit from 6:30 pm |
| Wood fence x5 | 0 | 10 wood | Solid posts that join up |
| Stone fence x5 | 0 | 10 stone | As wood fence |
| Hardwood fence x5 | 0 | 5 hardwood | As wood fence |
| Gate | 0 | 10 wood | Face it to open or close; walkable when open |
| Wood path x5 | 0 | 5 wood | Walkable floor; nothing creeps onto it |
| Stone path x5 | 0 | 5 stone | As wood path |
| Lightning rod | 0 | 1 iron bar, 5 leatherwing, 10 stone (v251; Stardew's 5 bat wings, a copper bar before) |
| Furnace | 0 | 20 copper ore, 25 stone | 5 ore + 1 coal -> a bar, ready at once |
| Charcoal kiln | 0 | 20 wood, 2 copper bars | 10 wood -> 1 coal, ready at once | Catches a storm's lightning as a storm cell (500g) |
| Brew barrel | 0 | 30 wood, 1 copper bar, 1 iron bar | Fruit -> wine (3 x fruit) in 7 nights; vegetable -> juice (2.25 x) in 4 |
| Egg press | 0 | 15 wood, 15 stone, 1 copper bar | Egg -> egg spread (190g) overnight |
| Loom | 0 | 60 wood, 30 fiber | 5 fiber -> cloth overnight |
| Oil press | 0 | 20 gel, 20 wood, 1 iron bar | Corn -> corn oil (100g) overnight |
| Bee box | 0 | 40 wood, 8 coal, 1 iron bar | Meadow honey (100g) every 4 nights, not in winter; with a ripe flower within 5 tiles, that flower's honey (v338) |
| Tree tap | 0 | 40 wood, 2 copper bars | Fixed to a grown alder: alder syrup (180g) every 8 nights |
| Gem copier | 0 | 50 stone, 3 iron bars, 1 storm cell | Copies a gem (quartz 1 night, violet stone 2), then starts again |
| Dryer | 0 | 30 wood, 1 copper bar, 20 stone | 5 fruit -> dried fruit (7.5 x + 25g); 5 mushrooms -> dried mushrooms |
| Mushroom log | 0 | 15 wood, 10 fiber | A mushroom every 4 nights, not in winter |
| Fish smoker | 0 | 20 wood, 1 iron bar | Fish + 1 coal -> smoked fish (2 x), ready at once |
| Seed maker (v216, Farming 9) | 0 | 25 wood, 10 coal, 1 gold bar | A crop the seed stall sells -> 1 to 3 of its seeds (10% of the time also 1 to 5 mixed seeds), ready at once; seeds go to the seed pouch. Not the Oasis's ruby stalk, fiber seeds or seed packets |
| Garden pot (v217) | 0 | 10 stone, 10 wood | Holds one crop on the farm, in the greenhouse or indoors (farmhouse, shed, attic). Indoors it grows in any season; outdoors it keeps to its crop's seasons, rain waters it and it withers when the season turns. Water it each day; fertilizer works in it. Picked up only when empty |

v338 (roadmap 117d): flower honey, Stardew's bee house. When a bee box's honey is ready, the nearest ripe flower within 5 tiles (straight-line; soil or a garden pot on the same map) makes it that flower's honey, worth 100g + twice the flower: primrose 160g, bluebell 200g, marigold 280g, cornflower 380g, dahlia 606g. No flower: meadow honey. Any honey fills a recipe's honey (plainest first) and is taken as honey by a neighbour who names it (Ines loves it, Bram hates it): data/items.js FILLS, systems/ingredients.js.

- Crafted objects go to the kit (slot 7). Placed on untilled farm grass only; not on the coop or barn footprint. They are solid. Picking one up returns it to the kit (machines only when empty).
- Sprinklers also water their tiles the moment they are placed.
- Fences, gates and paths come back to the kit when hit with the axe or pickaxe (2 energy). Stardew ratios: 2 wood, 2 stone or 1 hardwood a fence post, 10 wood a gate, 1 a path tile.
- Jarred value = 2 x item + 50g. Pumpkin 235g -> 520g over 3 nights (about 95g a day per crock).

### Weather (v20)

Rolled the night before, so the morning report can give tomorrow's forecast; the date line shows today's. Odds are Stardew's.

| Season | Rain | Of which storms | Other |
|---|---|---|---|
| Spring | 18.3% | 25% | |
| Summer | 12% + 0.3% a day of the month | 85% | Silvermist once a year (day 5 to 25) |
| Autumn | 18.3% | 25% | |
| Winter | none | | Snow 63% (looks only) |

- Rain, storms and Silvermist water all farm soil in the morning and soil tilled that day. The greenhouse is not affected.
- Festival days and a new farm's first day are always fair.
- Storms: 3 lightning strikes overnight. Each hits a lightning rod with no storm cell in it first; otherwise a random farm tile, killing any crop there. A rod's storm cell (500g, Stardew's battery pack) is collected by facing it.
- Silvermist (ours, in the role of Stardew's rare summer weather): 6 mist lilies (90g forage, jars in the crock) in the Wilds on top of the usual forage.

### Clearing the farm (v19)

A new farm starts cluttered: 8 grown alder trees, 3 large stumps, 25 weeds, 15 stones and 10 twigs on the grass below the path (never in building footprints or animal yards). Saves from before v19 get a lighter grove: 4 alders, 1 stump, 6 weeds, 4 stones, 4 twigs. Each night up to 2 weeds, stones or twigs creep onto free farm grass (60% chance each, at most 30 loose at once); paths, tilled soil and placed objects keep them off.

| Debris | Clear with | Swings (basic axe) | Drops | Stardew role |
|---|---|---|---|---|
| Weeds | Sword (free), hoe, axe or pickaxe | 1 | 1 fiber | Weeds |
| Stone | Pickaxe | 1 | 1 to 2 stone | Small stone |
| Twig | Axe | 1 | 1 to 2 wood | Twig |
| Large stump | Copper axe only | 5 (10 hp, power 2) | 2 hardwood | Large stump |
| Boulder (the layouts' rocks) | Steel pickaxe only | 3 (8 hp, power 3) | 15 stone, 15 mining XP | Farm boulder (steel pickaxe, 15 stone) |
| Alder (grown) | Axe | 10 | 10 to 14 wood, half the time an alder cone; leaves a stump | Oak tree |
| Old tree (a layout's loose trees, 304) | Axe | 10 | 10 to 14 wood; leaves a stump, no cone, no tap | Oak tree |
| Tree stump | Axe | 5 | 2 to 4 wood | Tree stump |
| Young alder | Axe, hoe or pickaxe | 1 | nothing | Sapling |

Each swing costs 2 energy, the copper axe does twice the damage; each pickaxe upgrade hits harder on the farm too (copper 2, steel 3, gold 4, umbrite 6). The rocks a farm layout puts on its land are boulders: solid until the steel pickaxe breaks them, and a broken one never comes back. The same goes for the trees a layout puts on its land (old trees, 304: 18 on an open field, 54 on Wide acres, up to 122 on the Wild farm); only the trees every farm has, its border and the few in its corners, cannot be felled. Alder cones go to the kit (slot 7) and are planted on open farm grass. A young alder grows a stage with 20% chance a night (4 stages, about 20 days), not in winter. Grown alders seed a free tile within 2 with 5% chance a night, up to 20 trees. Wood, hardwood and fiber are materials: kept for crafting, never shipped. Chopping gives foraging XP (12 a tree, 25 a large stump), stones give mining XP.

### Skills

| Skill | XP from |
|---|---|
| Farming | Harvest: sell / 10, at least 3 |
| Foraging | Each forage item: 5 |
| Fishing | Each catch: 4 + 3 x difficulty |
| Mining | Stone 1, copper 5, iron 12, gold 18, umbrite 50 (Stardew's, since 362; before: 3, 5, 7, 11), cinder rock 18 |
| Ranching | Petting 2, each egg 3, each milk 4 |
| Combat (v34) | Each slime: 3 (slimes trained mining before v34) |

- Levels 1 to 10 at 60, 230, 460, 780, 1300, 2000, 2900, 4150, 6000, 9000 XP (362): Stardew's 100 to 15,000 at 0.6, because our actions give about 0.6 of Stardew's XP. Until 362 level 10 took 3,100. A farm saved before keeps its levels and its progress to the next. In the simulator (three runs of two years, a bot that walks nowhere; one run before) Foraging reached 10 about day 70 (27 before), Fishing 61 (29), Farming 56 (40), Ranching 169 (80); Mining was at 9 after two years (10 on day 150 before).
- Each level: +2% chance per item of a bonus item when you gather with that skill (level 10 = 20%).
- Levels 5 and 10 each add +5 max energy (up to +60 across all six skills).
- Combat levels add 5 max health each (Stardew's).

### Weapons, monsters and rings (v36)

v404: creature health on Stardew's scale (data/monsters.js HP_SCALE, HP_GROWTH). Weapons, creatures' blows and the farmer's 100 health were Stardew's, creature health about an eighth of it (a floor-1 slime: 3 health, the old blade: 3 damage, one blow). Now a kind's own health is x7 and its growth with depth x2: a floor-1 slime 21 (Stardew's green slime 24, about 7 blows with the starter blade), a bat 28 (24), at floor 100 a bat 78 (lava bat 80) and a bone walker 150 (skeleton 140). Bombs, the blast ring and a deflected shot hurt creatures x7 (you, by bombs, as before); the toad charm eats creatures of 175 health or less.

Slot 5 (no hotbar change) swings the weapon chosen in the bag. Damage is Stardew's average for the weapon, scaled so the old blade (Stardew's rusty sword) does 3.

| Weapon | Kind | Damage | Where | Stardew role |
|---|---|---|---|---|
| Old blade | sword | 3 | start | Rusty sword |
| Paring knife | dagger | 2 | floor 5 | Carving knife |
| Steel shortsword | sword | 5 | floor 10 | Steel smallsword |
| Oak club | club | 11 | floor 20 | Wood club |
| Silver saber | sword | 10 | floor 25 | Silver saber |
| Hollow cutlass | sword | 11 | floor 40 | Cutlass |
| Stone mallet | club | 17 | floor 55 | Wood mallet |
| Greatsword | sword (slow) | 22 | floor 70 | Claymore |
| Iron dirk | dagger | 3 | drop, floor 3+ | Iron dirk |
| Burrow shank | dagger | 8 | drop, floor 50+ | Burglar's shank |

- Swords swing every 0.3 s, daggers every 0.16 s with shorter reach, clubs every 0.6 s with longer reach and three times the knockback of a dagger.
- v74 combos (data/animation.js COMBO): press again within 0.45 s of the last swing ending. v417: any press during a swing is kept, up to two (COMBO.queue), so three quick taps play a three-step combo; each farmer has their own combo state in two-player. v418: the steps before a spin (sword and staff) push at LEAD_KNOCK, 0.35 of the weapon's knockback, so a lone target stays in the spin's reach; the dagger's stab and the club's shockwave reach past a full push, so theirs is unchanged.

| Kind | Steps | Finisher | Recovery after it |
|---|---|---|---|
| Sword | horizontal sweep, vertical chop (v412), spin (v422: slides forward over its first 0.3, DASH, and strikes where the slide ends, so lunge + dash + reach equal the stab's 34 px; v423: only as far as brings the nearest creature ahead 2 px inside its reach, 10 px at most, none if one is in reach or none can be reached); v418: sweep and chop push at LEAD_KNOCK (x0.35) so the spin can reach | x1.5 damage, hits everything within reach + 6 px, x1.5 knockback outward | 0.15 s |
| Dagger | cut, cut (v419: ground-plane smears, forehand then backhand), stab | x1.5 damage, x1.4 knockback, 6 px lunge; v419: a narrow line ahead (STAB), 10 to about 37 px out and 8 px either side, landing halfway through the swing | 0.08 s |
| Club | swing (v420: a ground-plane smear), slam | x1.5 damage, a 26 px shockwave around the impact, x1.6 knockback outward; v420: lands at 0.65 of the swing (SLAM.land), as the club reaches the ground, with cracks, dust and a thud | 0.3 s |

  Stardew has no combo chain. The finisher's multiplier and recovery are set so a full combo deals the same damage per second as plain swings did (sword 3.33, dagger 6.25, club 1.67 times weapon damage a second), keeping Stardew's weapon scale; the gain is reach and crowd control.
  v412: the sword's first two steps became a horizontal sweep (drawn as a ground-plane ellipse) and a vertical overhead chop (v413: a foreshortened blade driven out along the facing on every side; it was a full arc facing sideways, a foreshortened blade facing up or down). Trails for sword, club and staff are filled crescent smears, and a blade's hit flashes a four-pointed star. Damage and timing are unchanged. The chop is the one step that hits a different area: a narrow line along the facing, striking halfway through the swing when the blade comes forward (CHOP.land), instead of a 16 px circle 12 px ahead (data/animation.js CHOP.hit). v417: the line is judged on the ground, feet to feet, as the circles are: a creature is hit when its 6 px footprint comes within 2 px of a line from 10 px out to the weapon's reach + 7 px, the same on every side, so up to 8 px either side and, with a sword, about 34 px ahead (v418; v414 had cut it to 31, from 36). The streak is that line drawn at hand height, 3 px lower. It reaches further but catches fewer creatures in a crowd. Stardew has no counterpart, as with the combo itself. 283: besides its reach on the ground, every swing strikes whatever its blade or light passes over as drawn, up to 24 px above a creature's feet (BLOW_TOP), so a longer weapon reaches as far as it looks.
  v419-v421: the same pass for the other weapons. Dagger: two ground-plane cuts, then a stab judged on a narrow line (STAB). Club: a ground-plane cut, then a slam drawn foreshortened facing up or down that lands with the club (SLAM.land), cracking the ground. Staff: both steps on the ground, the spin and the Sweep special raising a whirl that spreads out to their reach (WHIRL).
- v227 weapon specials (data/weapons.js SPECIALS, systems/specials.js), Stardew's three, on X (rebindable), right click, the pad's B or the Special button (touch, shown with the weapon in hand). The weapon slot's bar shows the cooldown.

  | Kind | Special | What it does | Cooldown |
  |---|---|---|---|
  | Sword | Block | 0.6 s: a monster that touches you is thrown back (220 knockback) and you cannot be hurt for 0.5 s after; any other hit is turned too | 1.5 s |
  | Dagger | Quick stab | 4 stabs 0.08 s apart straight ahead, each 0.6 of the weapon's damage (2.4 times in all), 18 px reach | 3 s |
  | Club | Ground slam | after a 0.35 s leap, the weapon's damage to every monster within 40 px, pushed outward and dazed for 1 s | 6 s |

  v286 (roadmap 94c): the special's tip (shown on the first mine floor of a session with the weapon in hand) stops for good once the special has been used (G.S.specialUsed, saved).
  Cooldowns are Stardew's (sword 1.5 s, dagger 3 s, club 6 s). Specials hit with crits, rings, professions, enchantments and forging like any swing. v231: farmer two has them too, on their controller's X (B, held, leaves), with their own cooldown, shown as a small bar under their feet (v232); their block guards them.
- Monsters (count grows to 10 a floor): slime (floor 1+), Hollow mite (3+, crawls), cave bat (12+, flies), bone walker (30+), Hollow serpent (50+, flies). Combat XP 3, 2, 6, 15, 20. Any kill: 1% chance of a weapon or ring from the floor's pool.
- v352 tuning (data/monsters.js, by role): spawn weight 0.4 for swarms (a pack is 4 to 5 bodies in one pick), 0.5 for signature and tanky kinds and the pebble crab, 0.6 to 0.7 for mid-difficulty kinds, the serpent 0.7 / 0.6 / 0.5 in the Hollow / Cavern / Vent, everyday kinds 1. Notice: 160 px flyers, 140 ghosts, thorn wasps and spitters (beyond the 96 px they shoot from), 128 chargers (before their 72 px charge), 96 burrowers, 80 mites, golems, shellbacks and shamblers, 200 the Gravewarden, 110 the rest. v353: a weight can be bands by depth, `[[from, w], ...]` by the floor of its zone, so a kind can be common early and rare deep. v354 bands in the Hollow: slime 2 / 1 from 20 / 0.5 from 50 / 0.3 from 80; mite 1.2 / 0.7 from 30 / 0.4 from 60; burrow beetle 1 / 0.6 from 50; tusk boar 1 / 0.7 from 70; bone walker 0.6 / 1 from 45; serpent 0.4 / 0.7 from 70; gloom hound 0.3 / 0.5 from 75; spitter 0.4 / 0.6 from 85; shellback 0.3 / 0.5 from 100. Knockback stays 1 until the Ember Vent is playtested with heavier creatures.
- v350 knockback (data/monsters.js `knockback`): how far a blow pushes a creature, times the usual; every push it takes is scaled (swings, bombs, the blast ring, the sword's block). v355 values by weight: 1.3 bats, firefly moths and swarms; 0.7 burrow beetle, tusk boar, bristle hog, pebble crab, sand wraith; 0.5 stone ram, sand bull, shellback, barrow shambler; 0.4 magma ram, crag shellback; 0.3 ember golem; 0 lava lurker. Gloom and cinder hounds keep 1 (a charging hound driven into a wall is dazed; lighter knockback tripled their fights in scripted duels); the Gravewarden keeps 1 pending a playthrough. Guild slaying goals pick their creatures by a query (`who` in data/guild.js: one kind, or a way of fighting where it lives), each counting exactly the creatures it did before; a new creature that fits counts toward its goal with no list to edit.
- 242: a push fades by time, not by frame: 120 px/s carries a creature 13 px on every device (data/gaits.js PUSH_FADE, PUSH_REACH).
- 242 gaits (data/gaits.js, `gait` in data/monsters.js): lurch (barrow shambler: a lunge at about twice its speed, a hang, a slow drag, weaving 20 degrees either side; stops 0.8 to 2.2 s on 6 in 10 of its wanders), rattle (bone walker, grave rattler: four steps at 2 to 3 times its speed, each stopping dead, then a freeze), sway (sand wraith and the undead guardians: 1.3 and 0.7 times its speed in turn). A gait never changes the average: `speed` still says how fast a kind covers ground.
- 243 gaits: stomp (ember golem: 18 px of ground a walk cycle, dust under each foot), hover (285, Prism Golem: straight on, rising and settling 2 px, no dust), sidle (pebble crab: runs 60 degrees off its way to one side, then the other, with stops), drift (wisps, tomb shade, mourning haunt: curves up to 54 degrees either side, rising 3 px), slither (hollow serpent, Ember Wyrm: 57 degrees either side), swoop (scorch rex: climbs 8 px and hangs, then dives at about 2.5 times its speed). Speed is measured toward where it is going, so a bending creature covers more ground but reaches you no sooner or later. Each creature's steps are up to 10% longer or shorter than its kind's.
- v348 notice distance (data/monsters.js `notice`). How near you come before a creature notices you: it starts to chase, keep its distance or come up from under the floor, cries its alert, and a phaser's fading is heard. Each kind can have its own (Stardew's bats and ghosts sense you from further off than its crawlers); every kind uses the old 110 px (about seven tiles) for now. `node tools/monster_stats.mjs` lists it.
- v346 spawn weights (data/monsters.js `weight`). Each creature on a floor is drawn by its weight, a number or one per zone (Stardew's mines make some kinds rarer than others). Every kind is weight 1 for now, the even draw of before; a balance patch can make one rare or common without code. `node tools/monster_stats.mjs --spawns <zone> <floor>` lists a floor's odds.
- v346 creature sounds (data/audio.js, sfx/creatures/). Each creature has a voice (slime, bug, beast, bone, ghost, ember, plant): a cry when it first notices you and one as it falls, under the defeat chime. The warnings have sounds of their own: a charger winding up, a spitter gathering a shot, a burrower's mound shaking, plus a burrower digging down, a mimic waking and its shell cracking, a blade glancing off a shell, a charger hitting a wall, a big slime splitting, a ghost fading in or out. They play where the creature is: full volume within 64 px, fading to nothing at 280 px, never from another map, and the same sound not twice within 0.12 s (a pack does not roar). Before v346 every creature sounded the same and the burrowers and shells borrowed the hoe and pickaxe.
- v250 loot tables (roadmap 85a, data/loot.js). Every monster rolls each row of its table on its own at each defeat; the thief's ring doubles the counts. Stardew by role: its monsters drop materials of their own (bug meat, bat wing, bone fragment, solar and void essence) and sometimes the ore of their floors.

  | Material | Sell | Stardew counterpart |
  |---|---|---|
  | Chitin | 8g | bug meat (8g) |
  | Leatherwing | 15g | bat wing (15g) |
  | Bone shard | 12g | bone fragment (12g) |
  | Wisp silk | 40g | rare ghost drop, priced as an essence |
  | Sunmote | 40g | solar essence (40g) |
  | Gloommote | 50g | void essence (50g) |

  | Monster | Loot (chance, count) |
  |---|---|
  | Slime | gel 75% (1-2), copper ore 5% |
  | Hollow mite | chitin 50%, fiber 20% |
  | Burrow beetle | chitin 40%, copper ore 20% |
  | Cave bat | leatherwing 50%, coal 15% |
  | Tusk boar | coal 25%, bone shard 20% |
  | Bone walker | bone shard 60% (1-2), iron ore 20% |
  | Stone ram | iron ore 30%, stone 50% (2-3) |
  | Hollow serpent | gloommote 10%, sunmote 10% (v251), violet stone 5% |
  | Gloom hound | gloommote 15%, gold ore 20% |
  | Sand wraith | bone shard 40%, cloth 10%, wisp silk 5% |
  | Scorch rex | sunmote 25%, coal 40% |
  | Dune scuttler | chitin 40%, copper ore 40% |
  | Sand bull | bone shard 30%, iron ore 30% |
  | Magma sprite | cinder 50%, sunmote 10% |
  | Ember golem | cinder 80% (1-2), gold ore 10% |
  | Cinder hound | cinder 40%, gloommote 10% |
  | Magma ram | cinder 80%, umbrite ore 3% |

  The materials sell from the bin and sit in the Bag's Materials tab.
- v251 uses for monster loot (roadmap 85b), Stardew's recipes now that we have its monster materials:

  | Recipe | Needs | Makes | Stardew counterpart |
  |---|---|---|---|
  | Bait | 1 chitin | 5 bait | 1 bug meat |
  | Wild bait | 10 fiber, 5 gel, 5 chitin | 5 wild bait | 10 fiber, 5 slime, 5 bug meat |
  | Lightning rod | 1 iron bar, 5 leatherwing, 10 stone | the rod | 1 iron bar, 1 refined quartz, 5 bat wings |
  | Great bomb | 4 gold ore, 1 sunmote, 1 gloommote (mining 8) | a bomb | mega bomb |
  | Bone meal | 5 bone shards | 5 soil boosters | bone mill (5 bone fragments, 5 to 10 basic fertilizer) |
  | Crawler steak (cooking, learnt the morning after combat 1) | 10 chitin | 50g, 50 energy | bug steak |
  | Umbrite band (combat 9) | 5 umbrite bars, 50 sunmote, 50 gloommote | a ring: the ember and glow rings at once (1,000g) | iridium band |

  Wisp silk has no use yet; it comes with the lantern wisp (85f). Chitin, leatherwing and bone shards are universally disliked as gifts, like gel and ore.
- v228 chargers (data/monsters.js CHARGE, systems/monsters.js chargeTurn). Within 72 px and rested, a charger stops and winds up (it flashes and shakes: the tell), aiming at you until it goes; then it rushes in a straight line, hurting 1.5 times as much on contact; then it stands winded, open to hits. One that runs into a wall or a rock, or into your sword's block, stands dazed (stars over it) for longer. Between charges it walks after you and rests 2 s. Two rush twice in a row, the second wind-up shorter.

  | Charger | Where | Health | Damage | Wind-up, rush, length | Winded / dazed | XP |
  |---|---|---|---|---|---|---|
  | Burrow beetle | Hollow 6+ | 8 + floor/2 | 5 + floor/2 | 0.5 s, 110 px/s, 0.4 s | 0.8 / 1.6 s | 4 |
  | Tusk boar | Hollow 15+ | 16 + 2 × floor/3 | 8 + floor | 0.6 s, 140, 0.6 s | 0.9 / 1.6 s | 8 |
  | Stone ram | Hollow 35+ | 36 + 2 × floor/3 | 12 + floor | 0.7 s, 150, 0.7 s | 0.9 / 2 s | 16 |
  | Gloom hound | Hollow 60+ | 52 + floor | 14 + floor | 0.45 s, 160, 0.45 s, twice | 0.9 / 1.6 s | 22 |
  | Dune scuttler | Sunken Cavern | 40 + floor/2 | 16 + floor/4 | 0.35 s, 150, 0.35 s | 0.6 / 1.6 s | 20 |
  | Sand bull | Sunken Cavern | 80 + 2 × floor/3 | 22 + floor/4 | 0.8 s, 170, 0.9 s | 1.1 / 1.6 s | 32 |
  | Cinder hound | Ember Vent, Smoke Peak | 56 + floor/2 | 22 + floor/5 | 0.4 s, 170, 0.5 s, twice | 0.8 / 1.6 s | 34 |
  | Magma ram | Ember Vent, Smoke Peak | 140 + floor | 30 + floor/5 | 0.8 s, 150, 0.8 s | 1 / 2.2 s | 48 |

  v266 (roadmap 88a, Nuno): a rush now bends toward you at up to 2.4 radians a second (CHARGE.turn), so standing still or stepping aside early gets you hit and a late sidestep still works; and every charger has twice its old health (CHARGE.tough; the health column above includes it). Nuno chose more health over blade resistance, which stays the shellbacks' trait. The burrow beetle (`burrow: true`) travels under the floor between rushes as a mound nothing can hit, sliding after you at twice its walking speed; when close (14 px) or after 4 s the mound shakes for 0.5 s, it comes up and winds up at once, and after its rush (winded or dazed) it digs back down for 6.5 s (BURROW's rest and under). v267 (88b): every burrower digs down by sinking into its mound for 0.45 s (BURROW.sink; out of reach, with the hoe's dig sound) instead of vanishing in a burst, and coming up plays the dig sound too; the mound is lighter earth, and the beetle's shell (its colour and rim) shows on top of its mound.

  Health, damage and XP sit beside the walkers that share their floors (the bone walker at 30+, the sand wraith, the ember golem), as Stardew's chargers do beside its other monsters of a level (shadow brutes beside shadow shamans). Each floor's monster count is unchanged: chargers share it with the others.
- Rings (two worn; Stardew's ruby, topaz, aquamarine, jade, vampire, slime charmer, burglar's glow and Yoba rings): Ember +10% damage, Stone +1 defense, Tide +10% critical chance, Moss criticals x1.5, Leech +2 health a kill, Slime ward (no slime does harm: v346, every slime, the moss and ember slimes too), Thief's (double drops), Glow (40% more light), Guardian (137i: 1 in 10 when hit, a guard soaks the next 20 damage for 10 seconds; from floor 50 down and in the deep zones). Floors 15, 35, 45 and 65 give one; the rest drop.
- Boots found on floors 30, 60 and 80: Tunnel boots (3), Ember boots (4), Deepstone boots (5 defense).
- v37: floor finds wait in a treasure chest on their floor (old saves keep the finds they took).

### Mimics, burrowers and swarms (v253, roadmap 85d1)

Three new ways to fight (data/monsters.js MIMIC, BURROW; systems/monsters.js), Stardew's by role, each with a kind of its own. `to` keeps a kind to a band of floors, as Stardew's rock crabs, duggies and dust sprites keep to theirs.

| Kind | Floors | Way | Health | Damage | XP | Loot | Stardew counterpart |
|---|---|---|---|---|---|---|---|
| Pebble crab | 1 to 40 | mimic | 6 + floor/3 | 5 + floor/2 | 4 | chitin 40%, stone 60% (2-4), copper ore 15% | rock crab |
| Burrow mole | 8 to 35 | burrow | 5 + floor/4 | 6 + floor/2 | 5 | fiber 30%, copper ore 25%, geode 3% | duggy |
| Soot puffs | 40 to 80 | swarm, packs of 4 or 5 | 2 + floor/10 | 4 + floor/5 | 3 each | coal 30%, Hollow quartz 3% | dust sprite |

- Mimic: sits among the rocks looking like one (grey, still, harmless). Stepping within 20 px or hitting it wakes it; the first hit only cracks its shell (no damage), the rest land as usual. Stardew's rock crab wants the pickaxe; ours takes any hit.
- Burrow: under the floor it is a mound that slides after you beneath the rocks, and nothing touches either way. Within 14 px, or after 4 s of chasing, the mound shakes for 0.5 s (the tell), then it is up for 1.6 s, hurting and hittable, then digs down for 2.5 s before it can rise again.
- Swarm: a pack fills one of the floor's spawn slots, so a floor of puffs holds more bodies than usual. Quick (42 px/s) and weaving; a club or a sword's spin catches several.
- v254 (85d2): the same three ways in the deep dungeons, with stats beside each dungeon's other kinds:

  | Kind | Where | Way | Health | Damage | XP | Loot | Stardew counterpart |
  |---|---|---|---|---|---|---|---|
  | Lava lurker | Ember Vent, Smoke Peak | burrow (a lava ripple under the floor) | 40 + floor/4 | 26 + floor/5 | 40 | cinder 50%, sunmote 15% | lava lurk |
  | Dust devils | Sunken Cavern | swarm, packs of 4 or 5 | 8 + floor/10 | 10 + floor/10 | 8 each | stone 30% (1-2), copper ore 10% | dust sprites, deeper |
  | Ash swarm | Ember Vent, Smoke Peak | swarm, packs of 4 or 5 | 12 + floor/10 | 14 + floor/8 | 10 each | cinder 20%, sunmote 3% | dust sprites, deeper |

  Dust devils and the ash swarm are the soot puff's shape in their own colours; the lava lurker has its own picture.

### Spitters (v255, roadmap 85e1)

Shooters (data/monsters.js SHOOT, systems/monsters.js shootTurn), Stardew's shooting mages and squid kids by role. A spitter keeps 48 to 96 px from you, backing off when you close in. Every 2.4 s it glows for 0.45 s (the tell), then spits a glob at you: 95 px/s, gone after 2 s or at the first wall or rock, hurting as the spitter's own damage. Step aside, or block with the sword: a blocked glob goes back the way it came and hits the first monster it reaches for three quarters of its damage.

| Kind | Where | Health | Damage | XP | Loot |
|---|---|---|---|---|---|
| Hollow spitter | Hollow from floor 70 | 18 + floor/3 | 12 + floor/2 | 18 | sunmote 20%, gold ore 10% |
| Sand spitter | Sunken Cavern | 26 + floor/4 | 16 + floor/5 | 26 | sunmote 25%, gold ore 15% |
| Crag spitter | Ember Vent, Smoke Peak | 32 + floor/4 | 20 + floor/5 | 32 | sunmote 30%, gloommote 15% |

One shape, tinted per kind; its mouth glows the colour of its globs. The roadmap sketch put the crag spitter on Smoke Peak alone; it lives in the Vent too, as every Vent kind does, rather than adding a peak-only flag.

### Splitting slimes (v256, roadmap 85e2)

Stardew's big slimes by role (data/monsters.js SPLIT). A big one hops like a slime and is drawn half again as big. When it falls it splits into 2 small ones of its kind with 40% of its health and half its XP each, which do not split again. Every piece rolls its own loot and counts toward the lodge and the Bestiary.

| Kind | Where | Health (whole) | Damage | XP (whole / piece) | Loot (each) |
|---|---|---|---|---|---|
| Moss slime | Hollow floors 20 to 60 | 14 + floor/2 | 8 + floor/2 | 8 / 4 | gel 80% (1-3), fiber 25% |
| Ember slime | Ember Vent, Smoke Peak | 50 + floor/4 | 24 + floor/5 | 30 / 15 | gel 60% (1-2), cinder 30% |

They use the slime's bands in their own colours. The sketch gave the moss slime mixed seeds; those are seed packets, not items, so it drops fiber.

### Phasers and the armored (v257, roadmap 85f)

The last two ways to fight from the creatures plan (data/monsters.js PHASE, ARMOR):

- Phase (Stardew's ghosts): drifts over walls and rocks, 2.2 s solid then 1.6 s faded. Faded, it can neither hurt you nor be hurt; it flickers in the last 0.4 s before it changes.
- Armored (Stardew's armored bug): swords and daggers do a quarter of their damage and push it a quarter as far (Nuno's rule); clubs, bombs, the blast ring and globs sent back do it all. A blade's hit clangs.

| Kind | Where | Way | Health | Damage | XP | Loot |
|---|---|---|---|---|---|---|
| Lantern wisp | Hollow floors 50 to 80 | phase | 16 + floor/4 | 10 + floor/2 | 16 | wisp silk 15%, sunmote 5% |
| Tomb shade | Sunken Cavern | phase | 28 + floor/4 | 18 + floor/4 | 28 | gloommote 25%, bone shard 30% |
| Shellback | Hollow from floor 85 | armored | 30 + floor/3 | 14 + floor/2 | 24 | chitin 60% (2-3), umbrite ore 5% |
| Crag shellback | Ember Vent, Smoke Peak | armored | 70 + floor/3 | 28 + floor/5 | 45 | chitin 60% (2-3), umbrite ore 8% |
| Storm wing | Ember Vent, Smoke Peak | swarm, flying (packs of 3 or 4) | 14 + floor/10 | 16 + floor/8 | 12 each | leatherwing 50%, gloommote 10% |

The two phasers share the wisp picture (its heart is the glow), the shellbacks the shell, the storm wing the cave bat's. Wisp silk, the lantern wisp's own drop, tailors into the Wisp-silk shirt. The roadmap sketch put the crag shellback and storm wing on Smoke Peak alone; they live in the Vent too, as every Peak kind does.

### Lodge goals for the new creatures (v258, roadmap 85g)

One goal for each way of fighting added in 85d to 85f, each counting every kind that fights that way. Counts follow Stardew's monster eradication goals where it has one (60 rock crabs, 30 duggies, 500 dust sprites) and are sized like its goals of the same depth otherwise.

| Goal | Counts | Reward | Stardew |
|---|---|---|---|
| 60 pebble crabs | crab | Stone ring | 60 rock crabs |
| 30 burrow moles and lava lurkers | mole, lurker | Digger's cap (hat, new) | 30 duggies, hard hat |
| 500 swarming creatures | soot puffs, dust devils, ash swarm, storm wings | Thief's ring | 500 dust sprites, burglar's ring |
| 100 spitters | the three spitters | Tide ring | ours |
| 200 moss and ember slimes | each piece counts | Moss ring | ours |
| 100 lantern wisps and tomb shades | wisp, shade | Glow ring | ours |
| 60 shellbacks | shellback, crag shellback | Shell ring (new: 3 more defense, 400g) | crabshell ring (+5 defense) |

137d: the two families no goal counted. Every creature outside a boss's lair now counts toward some goal (tests/guild-goals.test.mjs keeps it so).

| Goal | Counts | Reward | Stardew |
|---|---|---|---|
| 150 creatures of the Duskmarch | bristle hog, wasp, stump, rattler, shambler, haunt | Mourner's ring (new: +25% against the undead, 500g; stacks with crusader) | 150 void spirits, a late region's mixed family |
| 30 ember golems | golem | Ember ring | 30 duggies, a tough kind |

### Busy floors (v259, roadmap 85h)

Stardew's infested floors by role (data/monsters.js BUSY). From Hollow floor 10, any floor that is not a fifth (the lift's stops stay safe) is busy one time in 15. A busy floor holds 2.5 times the usual count, up to 18 creatures, all of one kind drawn from that floor's own (a pack still comes as a pack). No rock hides its ladder: when the last creature is down, a ladder opens on open floor near the middle. A notice says so on arrival. Only the Hollow has them for now; the Sunken Cavern, Ember Vent and Smoke Peak are unchanged.

### The challenge brazier and elites (v260, roadmap 85i)

Stardew's Shrine of Challenge by role, opt-in only (Nuno). The brazier is a row in the Wardens' Lodge dialog (the roadmap sketch put it at the Hollow's entrance; the lodge stands beside the Hollow and needs no new map piece). Light it or douse it any time; it takes effect from the next floor entered. While it burns (data/weapons.js ELITE):

- every monster in the Hollow, Sunken Cavern, Ember Vent and Smoke Peak has 1.25 times its health and damage;
- one in 10 is an elite: a pulsing gold ring at its feet, 3 times its health and 1.5 times its damage (on top), 3 times its XP, a sure sunmote or gloommote, and its rare-drop roll (weapons and rings) 5 times as likely;
- the Bestiary card notes when you have beaten an elite of a kind.

Cold, nothing changes. Saved as `G.S.brazier` (false in old saves). The farm's night slimes are never affected.

### Seasonal night creatures (v261, roadmap 85j)

From 8 pm, once a night on each map, the season's creature comes out on the farm you are on (any layout, Nuno's call) and in the Wilds: 2 or 3 bodies on a farm, 3 or 4 in the Wilds. On the wild farm they join its slimes. They never appear in the dungeons (`surfaceOnly`). Stardew has no counterpart beyond the wilderness farm's night monsters, so their stats sit beside the Hollow's first floors. The first night a kind appears, a notice warns you.

| Season | Kind | Way | Health | Damage | XP | Loot |
|---|---|---|---|---|---|---|
| Spring | Bramble sprites | swarm | 4 | 5 | 3 | fiber 40%, wood 10% (1-2) |
| Summer | Firefly moth | fly | 6 | 6 | 4 | leatherwing 30%, sunmote 5% |
| Autumn | Gourd lurker | mimic (asleep as a pumpkin) | 10 | 6 | 5 | chitin 30%, pumpkin 10% |
| Winter | Frost wisp | phase | 8 | 7 | 6 | wisp silk 10%, gloommote 5% |

They are drawn from shapes already on the sheet (puff, bat, crab, wisp) in their own colours. The lodge's goal: 50 night creatures, any season, for the Leech ring.

### Rocks block swings (v263, roadmap 87a)

A swing or weapon special (systems/monsters.js strikeArea) reaches a creature only if no solid tile (a rock, a wall, a tree) lies on the line from you to it, traced in 4 px steps. Creatures that pass over rocks can still be hit over them: flyers, phasers, the storm wing, and burrowers that are up (Nuno). Burrowers under the floor stay unhittable. Bombs and the blast ring are not swings and still reach behind rocks.

### Attack effects (v264, roadmap 87d)

Effects only, no rule changes (polish finds 37 to 39). Each kind has a material (data/animation.js MATERIAL; 423: every kind has a line, guardians too): gel, bone, cloth, ember, chitin, smoke, sand, spirit, stone, scale, wood, leaf, dust, fur. Gel, cloth, chitin, stone, scale, wood and fur fly in the colours the creature is painted in, measured from its art as the sheets are built (chips); the plain slime's in the colour it has on. A hit throws a few chips of it the way the blow pushed, with a white flash at the point of contact; a defeat bursts in it. Embers, smoke, spirit motes and dust rise; the rest fall. Tells no longer flash white: a charger winding up pulses red and paws the ground, a spitter takes its glob colour with a ring gathering at its mouth. Charges trail dust, globs trail and splash, burrowers surfacing throw up earth (the lava lurker, lava).

### The Bestiary (v252, roadmap 85c)

The journal's Creatures tab. A kind counts as met once it is on the map you are on, or falls. Each met kind has a card: its picture, where it lives, a line on how it fights (by the way it moves: hop, crawl, fly, walk, charge), how many you have defeated, its lodge goal's progress and reward, and its loot table, each item named once that kind has dropped it for you ("?" until then). Only met kinds are listed (140b); the tab's first line counts how many are left. Stardew has no bestiary; its monster eradication goals at the guild are the nearest thing, and the card shows those.

Old saves: every kind with a defeat counts as met. Their drops start unknown, since saves never kept them.

### Weapon tiers (v282, roadmap 93c)

Hale tempers any weapon you own at the Wardens' Lodge, up three tiers (data/guild.js WEAPON_TIERS). Defeats count while the weapon is in slot 5 (G.S.weaponKills, per weapon, never reset), so the thresholds are totals. Stardew by role: the galaxy-to-infinity step (three galaxy souls and an iridium bar, about +29% damage) split in three; defeats at its slaying goals' scale; gold at the guild's weapon prices.

| Tier | Defeats | Materials | Gold | Damage over new |
|---|---|---|---|---|
| Honed | 50 | 10 chitin, 5 bone shards | 500g | +10% |
| Tempered | 150 | 10 leatherwing, 5 sunmotes | 1,500g | +20% |
| Wardsteel | 400 | 3 gloommotes, 1 umbrite | 4,000g | +30% |

The tier multiplies damage after rings, professions, forge gems and mastery. The tier name goes before the weapon's name in the bag and the lodge ("Honed oak club"), and its swing trail glows in the tier's colour (pale blue, green, violet). Every weapon can be tempered; on the old blade the 30% is under 1 damage, which the lodge row shows plainly. v285 (roadmap 94a): the lodge lists each need of the next tier on its own line, ticked when met, with plural names; the forge names weapons with their tier too. v283 (roadmap 93d): the bag's Used in list names the tier each material goes into (where: Lodge). The balance bot tempers the weapon it uses once the defeats and materials are in, and keeps those materials for it instead of shipping them.

### The Wardens' Lodge, bombs, treasure and geodes (v37)

The lodge (Stardew's adventurers' guild) stands in the Wilds east of the Hollow. It opens once you have reached floor 1. Warden Hale (original) runs it.

| Hale sells | Price | Once you reach | Stardew counterpart |
|---|---|---|---|
| Oak club | 250g | floor 1 | wooden blade, 250g |
| Iron dirk, Steel shortsword | 500g | floor 10 | early guild blades |
| Silver saber | 750g | floor 20 | silver saber, 750g |
| Tunnel boots | 750g | floor 30 | work boots |
| Hollow cutlass | 1,500g | floor 40 | cutlass, 1,500g |
| Stone mallet | 2,000g | floor 50 | wood mallet, 2,000g |
| Ember boots | 1,250g | floor 60 | combat boots, 1,250g |
| Greatsword | 2,000g | floor 70 | claymore, 2,000g |

| Slaying goal | Reward | Stardew goal |
|---|---|---|
| 1,000 slimes | Slime ward | 1,000 slimes, slime charmer ring |
| 80 Hollow mites | Mite fang (dagger, 13) | 80 cave insects, insect head |
| 200 cave bats | Leech ring | 200 bats, vampire ring |
| 50 bone walkers | Bone helm (hat) | 50 skeletons, skeleton mask |
| 250 Hollow serpents | Blast ring (defeated monsters burst: 1.5 tiles, 12 damage, never hurts you) | 250 serpents, napalm ring |

- Kills count anywhere, the wild farm's slimes included. Claim each reward from Hale once.
- Bombs (kit slot, Hollow only; a 1.6 s fuse; you take half damage inside the blast):

| Bomb | Recipe | Learnt | Radius | Damage | Stardew |
|---|---|---|---|---|---|
| Ember bomb | 4 copper ore, 1 coal | mining 1 | 2 tiles | 15 | cherry bomb (radius 3) |
| Blast bomb | 4 iron ore, 1 coal | mining 6 | 3 tiles | 30 | bomb (radius 5) |
| Great bomb | 4 gold ore, 1 sunmote, 1 gloommote (v251; 1 iron bar, 2 coal, 10 gel before) | mining 8 | 4 tiles | 60 | mega bomb (radius 7; 4 gold ore, solar and void essence) |

- Rocks a bomb breaks give their drops and mining XP, with no energy spent.
- Treasure chests: the floor-find floors, plus a 3% chance on any other floor from 10: 2 to 4 geodes, bars, 5 to 10 coal, 2 to 4 bombs or a gem, by depth.
- Geodes: 1.5% per broken rock (doubled by the excavator), geode floors 1 to 39 (sells 50g), frost geode 40 to 79 (100g), magma geode 80+ (150g); Stardew's prices and depths. Bram cracks one for 25g (Stardew's blacksmith; it moves to the blacksmith with item 22).
- Contents: about half ore, stone and coal, half gems. New gems: Hollow amber 80g, Frost tear 75g, Ember quartz 100g, Tidestone 180g, Heartstone 250g, Starstone 750g (Stardew's topaz, frozen tear, fire quartz, aquamarine, ruby, diamond). The gem copier copies them in 2 to 5 nights.

### Raw food (v300)

Crops, tree fruit, forage, fish and animal products can be eaten straight from the bag or an item slot, as in Stardew: each gives its Stardew counterpart's energy (by role), health 45% of it. Cooking keeps its edge: dishes give 50 to 200, most raw food 25 to 75, and no dish gives less than one of its raw ingredients (drinks are for their buff, as Stardew's coffee is). Not edible, as in Stardew: the pumpkin, wheat and ruby stalk roles (pumpkin, wheat, rhubarb), shells and coral, ice moss, holly, wood narcissus, snow crocus and sweet vetch (daffodil, crocus, sweet pea), wool, feathers, the lucky paw and legendary fish.

| Food | Energy | Stardew counterpart |
|---|---|---|
| Turnip, lettuce, cucumber, red onion, snap pea, corn | 25 | Parsnip, bok choy, green bean, corn |
| Sweet pepper / cherry tomato / beet | 13 / 20 / 30 | Hot pepper / tomato / beet |
| Radish, celeriac / lingonberry / frost kale | 45 / 38 / 50 | Radish, yam / cranberries / kale |
| Fava bean, carrot / summer squash, broccoli | 75 / 63 | Cauliflower, carrot / summer squash, broccoli |
| Melon / gleamfruit | 113 / 125 | Melon / starfruit |
| Wild and crag leek / sunberry, fire berry, frost berry | 40 / 63 | Leek / spice berry, crystal fruit |
| Hollow cap, wood ear, hill grape, cinder berry / chanterelle / morel | 38 / 75 / 20 | Common mushroom, grape / chanterelle / morel |
| Other forage (sorrel, thyme, rosehip, frost root, fern, dandelion, plum, bramble, mint) / hazelnut, snow yam / poppy, mist lily | 25 / 30 / 45 | Dandelion, blackberry, winter root, wild plum / hazelnut, snow yam / poppy, fairy rose |
| Egg / duck egg, milk / goat milk, mossback egg / strider egg / truffle | 25 / 38 / 63 / 75 / 13 | Egg / duck egg, milk / goat milk, dinosaur egg / ostrich egg / truffle |
| Every tree fruit | 38 | Every Stardew tree fruit |
| Fish: up to 40g / 60g / 100g / more | 13 / 25 / 38 / 50 | Sardine to catfish |

### Gear (v398, roadmap 128; docs/sketches/128-gear.md)

Ten slots: main hand, off hand, helmet, chest armor, gloves, boots, amulet, ring, ring, trinket. Every piece is an item of its own (G.S.gear), made from a base type (data/gear.js), worn from the bag's Gear tab; a gear bag holds 36 (worn pieces do not count). Worn gear's stats go through the status system's calculator. The main hand always holds a weapon; hammers (the clubs) and the greatsword are two-handed. The wardrobe keeps deciding looks; boots with defense are also gear (their stats). v399 (128c): the equipment screen in the bag's Gear tab: the farmer between the slots (armor left; amulet, rings, trinket right; hands beneath), a card for the piece picked (rarity colour, stats, specials, the change against what is worn), damage, critical hits, armor, speed and attack speed, and the gear bag as a grid. Rarity and affixes (128b), helmets, chest armor, gloves, amulets and off hands (128d) and reforging (128e) follow.

#### Corvin's bench (v403, roadmap 128e)

At the smithy (Open the bench): reforging one affix costs, by rarity, uncommon 5 cinder and 250g, rare 10 and 500g, epic 20 and 1,000g; all affixes at once twice that. The new affix comes from the piece kind's pool (never a copy of its other lines; it may come back as itself with a new value), in the tier of the piece's item level. Selling a carried piece: its kind's base (weapon, boots, chest, off hand 60g; helmet and gloves 50g; amulet 70g; trinket 400g; a ring half its Stardew price) plus 3g an item level, times 1, 1.5, 2.5 or 4 by rarity, to the nearest 5g. Common pieces carry no affixes, so they have nothing to reforge.

#### The new kinds (v402, roadmap 128d)

| Kind | Pieces (drop level: stats) |
|---|---|
| Helmet | Leather cap (0: defense 1), Iron helm (35: 2), Deepstone helm (90: 3, physical effects 10% shorter) |
| Chest armor | Padded jerkin (0: defense 1), Leather vest (15: 2), Chain shirt (40: 3), Iron cuirass (75: 4), Umbrite cuirass (120: 6) |
| Gloves | Work gloves (0: energy cost -3%), Leather grips (15: attack speed +3%), Iron gauntlets (50: attack +5%), Deft gloves (90: critical chance +3%) |
| Amulet | Shell charm (0: luck +0.01), Amber tooth (20: max energy +20), Serpent fang (30: poison resistance 15%), Ember locket (60: fire resistance 15%), Moon pendant (90: healing +10%) |
| Shield (off hand) | Wooden buckler (0: defense 1, block 5%), Iron shield (40: 2, 8%), Tower shield (90: 3, 12%, speed -5%); a block turns a creature's blow aside, never lava or a falling stone |
| Tome (off hand) | Field guide (10: skill XP +5%), Scholar's tome (60: +8%, critical chance +2%) |
| Catalyst (off hand) | Venom gland (30: +15% of each hit as poison), Ember core (50: fire), Frost shard (50: frost), Storm glass (90: +20% as lightning) |
| Off-hand dagger | Parrying dirk (20: attack speed +5%, critical chance +2%) |
| Staff (two-handed) | Ash staff (damage 7), Thorn staff (14), Crystal staff (24); reach 24 (the club's 18), cooldown 0.45 s, blunt (full damage on shells); Sweep: 5 s, everything within 30 px takes 0.8 of a blow and is thrown back |

#### Rarity, affixes and drops (v401, roadmap 128b)

Item level: the strength of the depth where a piece dropped (Hollow floor n: n; the Cavern 100 + 2n; the Peak 100 + 3n; the Vent 130 + 3n; outside the mines 10). What drops: weapons whose damage x 4 is at most level + 12, rings whose Stardew price is at most 300 + 7 x level, boots whose defense x 20 is at most level + 20, trinkets from level 60 (never the old blade, the Gravewarden blade, the umbrite band or the ice cleats); kinds weigh weapon 35, ring 35, boots 20, trinket 10.

| Rarity | Affixes | Weight at level 1 | At level 150 | Salvage |
|---|---|---|---|---|
| Common | 0 | 64 | 64 | 1 cinder |
| Uncommon | 1 | 24 | 33 | 2 |
| Rare | 2 | 9 | 18 | 4 |
| Epic | 3 | 1 | 4.75 | 8 |

Bands (255): a third of the gear dropped in a mine band is drawn evenly from its own list, as far as the depth allows it; the rest is anything the depth allows (data/affixes.js BAND_GEAR; the Deep and the Abyss go by the band they borrow).

| Band | Favours |
|---|---|
| Rootways | Moss ring, Slime ward, Leather cap, Wooden buckler, Ash staff, Amber tooth |
| Flooded Galleries | Tide ring, Shell ring, Shell charm, Venom gland, Serpent fang |
| Frost Halls | Work gloves, Field boots, Frost shard, Frost rod |
| Bone Crypts | Mourner's ring, Leech ring, Guardian ring, Scholar's tome |
| Magma Rifts | Ember ring, Ember boots, Ember locket, Ember core, Blast ring |
| Crystal Hollows | Glow ring, Crystal staff, Storm glass, Moon pendant |
| Drifts | Savage ring, Thief's ring, Amber tooth, Dune blade |
| Buried Streets | Mourner's ring, Guardian ring, Thief's ring, Scholar's tome |
| Umbrite Veins | Umbrite cuirass, Deepstone helm, Deepstone boots, Storm glass |
| Drowned Necropolis | Tide ring, Shell ring, Mourner's ring, Leech ring |
| Slag Galleries | Ember ring, Ember boots, Ember locket, Ember core |
| Bellows | Iron gauntlets, Iron cuirass, Tower shield, Stone mallet, Ember core |
| Ash Slopes | Ember ring, Ember boots, Ember core, Blast ring |
| Smoke Crown | Storm glass, Moon pendant, Lantern moth, Magpie charm |

An elite draws twice and keeps the better; a boss never drops less than rare, and (261) no weapon, helmet, chest armor, boots, shield or tome under two thirds of the strongest of its type its depth allows (BOSS_FIT; swords, daggers, clubs and staffs each by their own best). Drops: 1.5% of creature defeats (elites 4.5%), every boss, 30% of mine chests. Item level is the floor's strength in the mines, 70 in the Briarwild, 100 in the catacombs and 10 anywhere else (254: MAP_LEVEL). Affix tiers by item level (1: from 0, 2: from 40, 3: from 100), e.g. attack +3-5% / 5-8% / 8-12%, critical chance +2-3% / 3-5% / 5-8%, defense +1 / 1-2 / 2-3, speed +2-3% / 3-5% / 5-7%, resistances 8-12% / 12-18% / 18-25%, a skill +1 / +1 / +1-2 (data/affixes.js has them all). A full gear bag sends new pieces to the lost and found at the town hall.

### Creatures' debuffs (v397, roadmap 127)

A creature's blow that lands may give you its debuff (data/debuffs.js): ordinary creatures on the share shown, bosses on every blow. Each lasts seconds, shows on the HUD, and is never saved. Nuno's table, fitted to the game: mana is energy; stamina regeneration (none in the game) is a gentle energy drain, about 1 every 4 s; dodge parts are dropped; accuracy is a miss chance.

| Debuff | Creatures (chance) | Effect | Lasts |
|---|---|---|---|
| Slimed | slime 30% | speed -30% | 3 s |
| Wounded | hollow mite 15% | 1 health a second | 3 s |
| Disoriented | cave bat 30% | swings miss 25% | 4 s |
| Bone fracture | bone walker, grave rattler 30% | defense -2 | 6 s |
| Off balance | burrow beetle, on its charge | attack speed -30% | 3 s |
| Knocked down | tusk boar, bristle hog 25% | no swings or tools | 1 s |
| Crushed | stone ram, magma ram, crag shellback 30% | speed -20%, defense -2 | 5 s |
| Ripped | gloom hound 50% | 1 health a second a stack, up to 3 | 4 s |
| Bruised | pebble crab, shellback 30% | defense -1 | 5 s |
| Dazed | burrow mole 30% | no swings or tools | 0.6 s |
| Choked | soot puffs, ash swarm 30% | 1 energy every 4 s | 8 s |
| Mossbound | moss slime 30% | speed and attack speed -20% | 4 s |
| Venom | hollow serpent, thorn wasps 35% | 1 poison damage a second | 5 s |
| Corroded | hollow spitter 30% | defense -50% | 6 s |
| Soul drained | lantern wisp, mourning haunt 25% | max energy -20 | 20 s |
| Sandblind | sand wraith, dust devils 30% | swings miss 25%, light underground -35% | 5 s |
| Scorched, Burning | scorch rex, magma sprite, ember slime 35% | 2 fire damage a second | 4 s, 3 s |
| Lacerated | dune scuttler 30% | 2 health a second | 3 s |
| Trampled | sand bull 30% | speed -20%, 1 energy every 4 s | 6 s |
| Brittle | sand spitter, crag spitter 30% | charges hit 50% harder | 8 s |
| Haunted, Rot | tomb shade, barrow shambler 30% | healing -50% | 15 s |
| Overheated | ember golem 30% | tools cost 50% more energy | 10 s |
| Ignited | cinder hound 35% | 2 fire damage a second, healing -50% | 4 s |
| Molten wound | lava lurker 35% | 2 fire damage a second, defense -30% | 4 s |
| Electrified | storm wing 35% (lightning blows) | 1 energy every 2 s, interrupted every 2 s | 4 s |
| Thorned | bramble sprites 30% | 1 health a second while you move | 5 s |
| Dazzled | firefly moth 30% | swings miss 30% | 3 s |
| Frightened | gourd lurker 30% | attack -25% | 5 s |
| Frostbite | frost wisp 30% | speed and attack speed -25% | 4 s |
| Rootbound | stump lurker 30% | speed -60% | 3 s |
| Root infection | the Rootgnawer | 1 energy every 3 s, 1 health every 2 s | 10 s |
| Overgrown | the Mossmother | rooted 1.5 s, attack speed -30% | 5 s |
| Drowning | the Drowned Regent | 1 energy every 3 s, interrupted every 3 s | 9 s |
| Ancient curse | the Tomb King | healing -50%, max health -25% | 15 s |
| Death mark | the Gravewarden | damage taken +30% | 8 s |
| Soul shackled | the Bone Abbot | 1 energy every 3 s, arcane resistance -25% | 10 s |
| Deep freeze | the Rimehorn | speed -15% a stack; at 4 stacks frozen solid for 2 s | 6 s |
| Prismatic fracture | the Prism Golem | weak (-50%) to one of fire, frost, poison, lightning | 10 s |
| Infernal burn | the Ember Wyrm | 4 fire damage a second, healing -50% | 5 s |

### Cooking and buffs (v35)

v396 (roadmap 126): every buff is a status effect (docs/STATUS.md): one food and one drink at a time, the wishing stone's blessing and the Ossuary Chapel's ward, each until its time or bed; the savage ring's burst; on creatures, the frost rod's freeze (2 s) and the club's stun. The HUD shows the player's under the meters, with a tooltip of each one's bonuses and when it ends. Numbers as before (BUFF: speed +15% a level, attack +10%, luck +0.02).

Cooking needs the kitchen (the first farmhouse upgrade): face the stove. A kitchen counter is the fridge; cooking takes from the bag first, then the fridge. Eat dishes from the bag (I): energy as listed, health 45% of it (Stardew). A food buff and a drink buff can run together; a new one of the same kind replaces the old, and all end at bedtime. Values follow Stardew's dishes by role (sell, energy, buffs).

| Source | Recipes |
|---|---|
| Known from the start | Pan egg (egg; 35g, 50 energy) |
| Combat level 1 (v251) | Crawler steak (10 chitin; 50g, 50 energy; Stardew's bug steak) |
| The Lamplighter's night scene (138d) | Lamplighter's broth (wood ear and milk; 120g, 113 energy; Stardew's mushroom and milk soup): the one dish that restores sanity, 15 a bowl. 138f: Fenn's sells milk at 250g (Stardew's general store prices cooking staples at twice their sell price), so it can be made before you own a cow |
| TV cooking show (every 7th day; a rerun 3 days later) | Farm omelette, Spring greens bowl, Crisp turnip cakes (farming +1), Griddle cakes (foraging +2), Hearth bread, Oven fish, Garden medley, Flatbread supper, Pumpkin pottage (defense +2, luck +2), Honeyed carrots, Sugar biscuit, Brook soup (fishing +1), Ember eel (luck +1, speed +1), Thyme tea (drink: speed +1), Cheesy broccoli, Harvest stuffing (defense +2), Fortune plate (luck +3) |
| Neighbours (3 and 7 hearts) | Ines: Honey cake, Root cellar bake (foraging +2, defense +2). Bram: Field lunch (farming +3), Quarry snack (mining +3). Odile: Net mender stew (fishing +3), Wrapped fish (fishing +2). Tavi: Trail bun (foraging +3), Wanderer's feast (max energy +40, speed +1) |
| The tavern (the seed stall before v47) | Corn flatcake 100g, Raw slices 150g, Skillet caps 250g (attack +2), Triple thyme brew 5,000g (drink: speed +1, longer) |

- Buff strengths: a speed point is 15% faster walking, a luck point adds 0.02 to the day's luck, an attack point hits 10% harder; skill points add levels while they last.
- Daily luck: -0.1 to +0.1, rolled each morning and told as a fortune (morning report and the TV). It multiplies gem, rare egg and coal chances in the mine by 1 + 2 x luck, and on a lucky day each forage find doubles with a chance equal to the luck.
- TV (furniture, 750g, Stardew's budget TV): weather, fortune, cooking show.
- Wishfruit (Stardew: stardrop): +34 max energy for good. Five: the Frostlight Market (50,000g, once), mine floor 50, the first neighbour at 10 hearts, every village project funded, every fish caught.

### Professions (v34)

At level 5 pick one of two; at level 10 pick one of the two that follow it. Stardew's trees by role; farming and ranching split Stardew's farming tree. The choice opens when the level is reached (or from the bag, for saves that already had the levels).

| Skill | Level 5 | Level 10 after the first | Level 10 after the second |
|---|---|---|---|
| Farming | Tiller: crops +10% / Grower: crops grow 10% faster | Artisan: artisan goods +40% / Bountiful: a quarter of harvests give a second crop | Quickgrow: a further 10% faster / Seedsaver: a fifth of harvests give the seed back |
| Ranching | Rancher: animal products +20% / Breeder: eggs hatch in half the time | Coopkeeper: coop animals warm twice as fast / Shepherd: barn animals warm twice as fast, sheep every 2 nights | Nurturer: no friendship lost on unpetted days / Hatcher: hatched animals start at three hearts |
| Foraging | Forester: trees +25% wood / Gatherer: forage doubles a fifth of the time | Lumberjack: felled trees drop hardwood 25% / Tapper: taps fill in 6 nights | Botanist: forage always heirloom / Tracker: 2 more forage items a day in the Wilds |
| Mining | Miner: +1 ore per ore rock / Geologist: gems in pairs half the time | Blacksmith: 4 ore a bar / Prospector: coal twice as often | Excavator: gems and rare eggs twice as often / Gemologist: gems +30% |
| Fishing | Fisher: fish +25% / Pondkeeper: pond fish multiply a night sooner | Angler: fish +50% instead / Steady hand: 30% wider reel zone | Roemaster: roe +50% / Netter: roe 15% more often |
| Combat | Fighter: sword +10%, +15 health / Scout: 10% critical hits for double damage | Brute: sword +15% more / Defender: +25 health | Acrobat: slimes hurt 25% less / Desperado: criticals triple |

Original where Stardew's mechanic does not exist here: Bountiful, Quickgrow, Seedsaver, Nurturer, Hatcher (the farming and ranching split), Blacksmith (bars are not shipped), Excavator (no artifacts), Pondkeeper, Steady hand, Roemaster and Netter (no crab pots or treasure), Acrobat (no special moves). Selling bonuses apply when shipping, not in contests.

### Overnight surprises (v218)

At most one a night, rolled each morning in this order; none are bad (Nuno's pick). Chances follow Stardew's random night events (its witch is left out). Each farm's nights have their own fixed sequence, from the farm's name and the day, so reloading a save cannot roll a night again.

| Surprise | Chance a night | What happens | Stardew |
|---|---|---|---|
| Crop fairy | 1% | Every growing crop in a 3 x 3 patch of the farm ripens at once (not in winter) | Crop fairy, 1% |
| Meteorite | 1% | A meteorite lands on free farm ground: 12 hits (12 swings of the basic pickaxe, 3 of the gold) for 6 umbrite, 6 stone, 2 geodes, 25 mining XP | Meteorite (6 iridium ore, 6 stone, 2 geodes), 1% |
| Stone owl | 0.5% | A stone owl sits in front of the farmhouse, a decoration to keep or move | Stone owl, about 0.5% |
| Odd stone figure | 0.8% | An odd stone figure stands somewhere on the farm, a decoration to keep or move | Strange capsule, about 0.8% |

### Village and quest board

- West exit of the farm (path row, left edge) leads to Hollowmere Village: eight cottages (v76: each can be entered), a quest board, a fountain and the festival table. 420: on a phone a request's pay and Deliver go under its words, and an amount is written with its plural (data/items.js).
- Up to 3 requests at once; one new request most mornings; each lasts 5 days.
- A request asks for 1 to 5 of an item you can get this season (in-season forage and fish up to difficulty 3, stone, copper, and crops: one you carry, one that will be ripe in time, or one the stall sells that grows within the 5 days; 361: never anything from a place you have not opened; iron after floor 6; eggs and milk once you own the animals). Materials ask for 3 to 25.
- Reward: sell value x quantity x 3, rounded to 5g, paid at once, plus 50 friendship points with the neighbour who asked.

### Greenhouse

- Built overnight north of the path (footprint 9,1 to 12,2). Face it from the path to walk in; the door at the bottom of the interior leads back out.
- 21 by 6 beds (126 tiles). Crops planted inside ignore seasons and never wither. A trough by the door refills the can.
- Seeds are still only sold in season, so stock up before winter. Sprinklers, machines and lanterns can be placed on untilled beds.
- Stardew counterpart: the bought greenhouse (35,000g, no materials).
- 304: the row along the north wall is a potting bench and each corner holds a potted tree or fern: nobody walks there. The beds, the trough and the door have not moved.

### Ice fishing

- In winter the Wilds pond freezes. Casting anywhere but the ice hole (west edge, tile 15,10) is refused.
- The hole draws from the season's fish plus two ice-only fish. Counterparts: eel (85g) and lingcod (120g).

### Village projects (quest board)

| Project | Gold | Materials | Effect |
|---|---|---|---|
| Mine lift | 20000 | 8 iron bars | Start on any mine floor reached, not just every fifth |
| Street lamps | 12000 | 60 stone | The village and town count as lit at night: sanity drains 10 an hour there, not 15 (roadmap 138a; it moved the faint from 2 am to 3 am) |
| Saturday stalls (v165) | 25000 | 100 wood | Two stalls on the town green, Saturdays 9:00 to 14:00; Nell, Ysolde and Ferran take turns by week, selling three goods each at twice their sell price |

### Festivals (village square, 9:00 to 22:00)

| Day | Festival | What happens | Prizes |
|---|---|---|---|
| Spring 9 | Blossom Show | Enter one crop or forage item, judged by sell value | 600g at 100g+, 250g at 45g+, 80g otherwise |
| Spring 13 (v54) | Egg Hunt | Find 9 of 18 painted eggs hidden around the village in 50 seconds (walk over them) | First win: the egg-hunt wreath (a hat); later wins 1,000g; nothing if you miss (Stardew's Egg Festival: 9 eggs in 50 seconds, a straw hat) |
| Spring 24 (v58) | Ribbon Dance | Ask a marriage candidate you have met to dance around the ribbon pole (your spouse, if married) | They say yes from 4 hearts, or as your partner or spouse: +100 friendship points (one heart). A no stands for the year. Stardew's Flower Dance (+250 points, one heart there) |
| Summer 11 (v55) | Summer Potluck | Add one food item to the communal soup; Hob tastes it (with quality) | Every villager's friendship: +120 at 300g+, +60 at 160g+, 0 at 60g+, -50 below, -100 for trash (Stardew's Luau) |
| Summer 20 | Midsummer Catch | Enter one fish | 800g at 150g+, 300g at 60g+, 80g otherwise |
| Autumn 16 (v59) | Grange Fair | Set out up to 9 items from your bag; the judges score them. 14 points, plus for each item its quality (silver 1, gold 2, best 3) and value (20g+ 1, 90g+ 2, 200g+ 3, 300g+ 4), plus 5 for each kind of item up to six (crop, fruit, forage, fish, animal product, artisan good, dish, gem), less 2 for each empty slot | 90+ first prize 1,000g, 75+ second 500g, 60+ third 200g, otherwise 50g; your items come back. Stardew's Fair grange display, its star tokens paid as gold |
| Autumn 21 | Harvest Weigh-in | Enter one crop | 900g at 200g+, 350g at 100g+, 80g otherwise |
| Autumn 27 (v56), 22:00 to 23:50 | Maze Night | Walk a hedge maze (the same every year) to the chest at its heart | A gilded gourd once a year (sells 2,500g; everyone loves it as a gift). Stardew's Spirit's Eve and its golden pumpkin |
| Winter 12 | Frostlight Market | Stall: frost lantern 350g, warm cider 60g (+60 energy) | none |
| Winter 25 (v57) | Longnight Feast | A secret friend is named on Winter 18 (a note under the door); give them one gift at the table | The gift's friendship counts 5 times; you get a present back (a gem, a dish, a wine or the Starlit Primer). Stardew's Feast of the Winter Star |

The square on the day (340, `data/festivalSet.js`): each festival's own picture stands where the table is and opens it; two more pieces stand solid on the green at (12 to 17,15). Lanterns hang on the bunting on Maze Night, at the Frostlight Market and on Longnight. No egg is hidden behind a piece.

- One contest entry per festival per year. On festival days neighbours skip the farm and move about the square (v145); talking there gives double points (40) and a festival line.

### Local traditions (v110)

| Tradition | When and where | What happens | Stardew counterpart |
|---|---|---|---|
| The wishing stone | Every day, east of the village square | Touch it for one blessing until bed, at random: luck +2, speed +1, attack +2, defense +2, talks count double, or +60 energy now | The Statue of Blessings (one random blessing a day, free), refitted to our buffs at a good dish's strength; the energy one matches warm cider |
| The shell tide (211) | Summer 12 to 14, Saltreach Beach | 8 more shells each morning and one moonbow shell (300g); told in the morning report and the calendar | The beach's extra shells, Summer 12 to 14 |
| The Lantern Float | Summer 28, 22:00 to 24:00, Saltreach Beach | The village gathers on the sand after its usual day; face the sea and press Use to set your lantern, once a year. Talks count double (40), with a line for the night. 137c: setting your lantern gives each neighbour there 20 friendship (not one ill at home); the first year Bram gives a paper lantern, a decoration that glows after dark | The Dance of the Moonlight Jellies (a gathering to watch, no prize; ours stays small: a festival talk's worth and a decoration) |

### Gold sinks

One-off: 6,100g of upgrades, coop 1,200g + 1,200g of chickens, barn 3,000g + up to 4,400g of animals, crafting (machines 400 to 600g each, sprinklers 75 to 200g each; a full field of iron sprinklers is about 1,600g and 24 iron), lanterns 350g each with no cap. Hillside manor 12,000g, village projects 57,000g. Recurring: seeds, hay (10g per animal per night) and chicken feed (5g per chicken per night).

### Energy costs

Max energy 270 (300 and 340 with house upgrades, plus skill milestones). Hoe 2 (wide 3), water 2, clear withered crop 1, cast 8, pickaxe 2, axe 2 a swing. Cutting weeds with the sword is free (Stardew's scythe). Warm cider restores 60. 180h: running (Shift held) is 1.4 times walking pace for 1 energy per 10 seconds of running, about 60 for a whole day of it (Stardew has no run; Nuno: a small price so energy stays the limit). Not on horseback, on ice or at 0 energy. 180k: on a controller, the stick pushed all the way (its length 0.9 or more, a diagonal too) runs the same; every button was taken, so none moved. The second farmer does not run.

## Animation (v74)

Nothing here is saved or touches the economy (cosmetic randomness has its own generator, so the balance simulator's runs are unchanged).
- Tool swings (data/animation.js SWINGS): hoe 0.32 s, pickaxe and axe 0.34 s, can 0.42 s, seeds 0.26 s, cast 0.4 s. You are held in place for the first 0.12 to 0.3 s. v424: the hoe, pickaxe and axe swing overhead: facing up or down they are drawn foreshortened, raised behind the head and brought down in front. Their impact lands at contact, when the eased swing is 0.9 of the way down (TOOL_CONTACT: about 0.6 of the swing), not at 0.52. A faint smear follows the head; dirt leaves a ring of dust, stone sparks with a gold flash and a small shake, wood a white flash (IMPACT_FX). v425: the tile changes at contact too (core/landing.js): soil, rocks, debris, trees, watering, sowing, digging and cooled lava; energy is spent on the press, and a refusal (no water, nothing to till) is told on the press with no swing. Each farmer has at most one swing waiting to land; leaving a map, a mine floor being rebuilt, the night and the next swing land it first, and a new or loaded game drops it. A swing whose target went meanwhile (the other farmer broke that rock) does nothing. v426: coming down facing up or down, the pickaxe and axe are drawn end on (tools.png pickEnd, axeEnd: the pick's point and the axe's edge in line with the handle, SWINGS endOn); the hoe's blade lies across the swing and keeps its picture.
- v75: one action per swing. Use is ignored until the tool's swing ends (one press in its last 0.2 s is kept), so the swing time is also the fastest a tool can be used: about 3 axe, pickaxe or hoe strokes a second, 2.4 waterings.
- Pickups fly in over 0.32 s, at most 6 kinds at once; labels stack. The crafted pose lasts 1 s; placing 0.25 s.
- Hit-stop 0.06 s on contact; screen shake on stone, criticals, the spin and slam finishers, and when you are hurt.
- v281 (roadmap 93b): getting hit. The screen's edges flash red for 0.35 s and a red number (the health lost after defense) rises over whoever was hurt; the farmer is drawn red for the first 0.22 s of their 1 s safe time, then blinks as before. Under a quarter of top health the edges pulse red, and where a fight is on a low heartbeat sounds every 0.9 s. Reduced motion keeps the low-health edge still. v284 (roadmap 94b): in split screen each half has its own edge, flashing for its farmer and pulsing from their own health; the heartbeat is yours alone.
- v280 (roadmap 93a): heavier blows hold longer: 0.09 s on a critical hit, 0.08 s on a finisher (and the club's ground slam), 0.1 s when the swing defeats something; the longest that applies. Only the swing's art holds: cooldowns run on, so damage per second is unchanged. A struck creature squashes (30% wider, 25% shorter) and hops 3 px over its 0.25 s hurt time; a blade leaves a white slash mark across it (two crossed, gold, on a critical hit; bombs and the blast ring leave none); a defeat shakes the screen a little. Trails by weapon kind (data/animation.js TRAILS): a three-layer sword arc with a glint at the tip, three thin dagger streaks and speed lines on its stabs (v419: a thin smear on each cut and a tongue of light on its stabs), a wide club smear; gold on every finisher. Sounds: a swish of its own for the dagger and the club, a thud on a hit, a ring on a critical, a two-note pop on a defeat, a deep thump for the ground slam.
- 189: a hit's mark is by weapon kind (data/animation.js BLOWS): swords a cut, daggers a thin line through, clubs and staffs a burst and dust; 1.4 times the size on a finisher. Seven weapons colour their trail, mark and motes (WEAPON_LOOK). A swing into a rock throws sparks and does nothing to it. Effects only.
- v115 motion (data/animation.js MOTION): walking reaches full speed over 0.08 s (a reversal drops it to 40%); a reversal shows the side for 0.07 s; a 0.14 s settle on stopping; the tool fades out over 0.1 s after its swing. Idle: a blink every 2.5 to 5.5 s, a glance aside every 2 to 4 s after 7 s still (drawn only; the facing used by tools is unchanged). NPCs standing still blink.
- 180h faces (data/bodyLanguage.js FACES; render/bodyLanguage.js drawFace): happy (eyes creased, a smile, pink cheeks), sad (heavy lids, the mouth down, a tear), surprised (eyes open full height, an O, a hop), drawn over the face's own pixels so every eye shape and body type keeps its look. Yours for 1.2 to 2.2 s on a skill level, a quest, order or challenge done (happy), a legendary fish or a mimic waking (surprised), fainting or a hated gift (sad); a neighbour's with their emote (loved or liked gift happy, disliked, hated or a sigh sad, first meeting surprised). Two more idles for everyone: whistling (pursed lips, a note drifting up) and a tapping foot; Lio whistles and taps most, Juno taps. Faces are drawn standing, walking, working and fishing, and (180l) seated: yours on any chair, stool, bench or sofa, a neighbour's on a bench, two pixels lower with the head and without the surprise's hop. Nobody is drawn asleep (bed is a dialog and a fade, neighbours sleep out of sight), so there is no sleeping face.


v123, the world answers back (data/animation.js PERK, PICKUP, FLUTTER; looks only, nothing saved):

- A watered crop perks up, lifting 1 to 2 pixels for 0.35 s, and drips for 0.7 s.
- Anything new in the bag pops out where it came from, bounces once with a small skip sideways (0.3 s), then flies to you as before. The "+n Name" label comes 0.3 s later than it did; the item is in the bag at once, as before.
- Outdoors in wind past 0.35 lean (breezy days, rain and storms), the player's and neighbours' hair and shirts stir: a loose strand beside the head, two for long hair, and the hem flapping downwind, faster in stronger wind.


v124, neighbour reactions (Stardew's emotes by role; data/emotes.js, looks only):

| Moment | Bubble | Gesture |
|---|---|---|
| A loved gift (also a bouquet or pendant accepted) | heart | a hop |
| A liked gift | note | a hop |
| A disliked gift | frown | a shake of the head |
| A hated gift | red cross-hatch | a shake |
| The day's first hello | none | a raised hand |
| Meeting you for the first time | ! | a hop |
| Standing still outdoors in rain or a storm, about once in 40 s | none | a puff of breath |

A neutral gift shows nothing. Reactions play once the dialog closes; the talk bubble waits until they end.


v125, motion settings (menu; kept in this browser, not the save; core/motion.js):

| Setting | Choices | What it changes |
|---|---|---|
| Particles | full, fewer, off | Each burst at 100%, 35% (at least one) or none; at most 160, 48 or 0 on screen. Labels and damage numbers always show. |
| Shake | on, off | The screen shake on stone, criticals, finishers and getting hurt. |
| Hit-stop | on, off | The 0.06 s (up to 0.1 s on a critical, a finisher or a defeat, v280) a swing and the monster it strikes hold still on contact. Off makes a hit swing end that much sooner. |
| Motion speed | 100%, 75%, 50% | Particles, labels, pickups, the crop perk, neighbour reactions and the wind. Tool swings keep their timing. |

A system set to reduce motion starts with fewer particles and no shake.

## The HUD (v112)

Small, and only what matters right now. Nothing here touches the economy.

| Part | Shows | When |
|---|---|---|
| Clock panel | date, weather, time, place, gold, bin | always; minimal drops the farm name and bin |
| Second currency | tide nuts, casino coins | on the island and dig site; inside the casino |
| Energy | bar and value | always |
| Health | bar and value | hurt, or on the map where monsters live |
| Water | bar and value | the can in hand |
| Use prompt | what Use does on the faced tile, with its key (the verb on the touch Use button); v135: casting and hooking a bite too; 184a: over the head of a neighbour you face, under the tile when above it would cover your own farmer | something registered a prompt there; off with Prompts |
| Objective | the order or challenge in hand, else the board request due soonest | any open; off with Objective, gone in minimal |
| Messages | up to three, fading out after 2.6 to 7 s by length | on any message; on a new farm, held until the new game screen and arrival scene are done (v133) |

HUD size: 100% to 140%, never smaller (HUD text stays 16 px or larger). Full, minimal or hidden: V or the menu. Settings live in the browser, not the save.

v322 (roadmap 115): Layout, on a wide screen with a mouse. Over the field: the field fills the window (at 1280 x 800 about 43% more of it than beside), the clock and meters float top right, the five menu buttons in a slim column on the left, the hotbar at the foot, and the Basket line is not shown (the hotbar shows what you hold). Each panel turns see-through while your farmer is under it, and they hide while a cutscene plays. Beside the field: the side column as before. A browser new to the game starts over the field; one that already has a farm keeps the side column until its player switches (Nuno: on for new players, existing players keep what they know). Phones and touch screens keep their own layouts.

Phones held upright (v132): the field takes only its own height under the meters, the hotbar sits right under it, and the pad and Use button sit at the bottom of the screen by your thumbs. A long place name is cut short before it reaches the gold. Under 600 px wide the menu buttons drop their key hints. v289 (roadmap 95d): the Camera setting (Menu, Display; kept per browser): far shows the classic 24 x 16 tiles, near 18 x 12 (data/camera.js), each tile a third bigger; auto is near on a touch screen with a side under 600 px. 18 x 12 keeps the fishing meter in view and 9 tiles either side of you, more than a creature's 7-tile chase range. The view follows you on every map, as large maps always did. v290 (roadmap 95c): on a phone held sideways at 19:10 or wider the hotbar is a column between the field and the meters, so the field takes the full height: 844 x 390 goes from a 390 x 260 field to 468 x 312, 915 x 412 from 423 x 282 to 516 x 344; squarer phones keep the row, which leaves them the bigger field. Known issue: a cutscene staged across all 24 tiles can cut off an actor at an edge with the near camera. v287 (roadmap 95a): held upright, the goal and notices sit under the hotbar (v288, roadmap 95b: under 720 px tall the clock is one line, the Holding line goes, the pad buttons are 44 px and the hotbar slimmer; the field takes that room first, then the goal line moves under the hotbar, while notices stay over the field unless 110 px are free), in the room above the thumbs, so nothing covers the field; a short phone (no 110 px between the hotbar and the pad, 640 px tall) keeps them over the field. Held sideways, notices show one at a time in a smaller font, as upright. On every screen the goal and notices turn see-through while your farmer is under them.

v120: Text size, 100% to 150%, scales dialogs, the menu and the bag (the HUD has its own size); a card still fits the window and scrolls. Contrast puts solid black behind the objective, the Use prompt, messages and the basket line, with cream edges on the meters, buttons and hotbar slots. Signals no longer rest on colour alone: quality in the bag and chests shows as 1 to 3 pips (fine, prime, heirloom) in the tier's colour, a low meter is striped as well as red, and ripe crops and forage glint with a small cross instead of a single dot. The objective and the Use prompt now sit under open dialogs instead of over them.

## The shipping bin (v236)

Facing the bin, or a mini bin, opens a picker (Stardew's bin menu, Nuno's design, November 2026). Each stack is an item at one quality, with how many you carry and what one fetches (quality price and the selling professions, unchanged). Prices, payout time and what can be shipped do not change.

| Control | Does |
|---|---|
| − / + / All | how many of that stack to ship |
| Ship selected | puts the picked counts in the bin |
| Ship all | every stack except items pinned in the Bag (a pinned item still ships when picked) |
| Take back | the last stack put in comes back to the bag with its quality, and its gold leaves the bin, until the bin pays out overnight (Stardew's rule: the last item only) |

Materials (ore, stone, bars, gear) never show. Before v236 one press shipped everything else, dishes and books included.

## The Bag (v113)

The Bag (I) is the inventory screen. No prices or numbers change; there is no limit on what you carry (Nuno's choice, October 2026: no backpack slots).

| Tab | Holds |
|---|---|
| Items | everything carried: items, seeds, kit; grid or list, search, kind tabs, sort, pins, detail, compare |
| Gear | weapons, rings, trinket, books, the rod's bait, tackle and bobber, the kit |
| Skills | levels, XP, professions, mastery |
| Wardrobe | clothes worn and owned |
| Tools and seeds | tool tiers, every seed with its season, every material with its count |
| Fish log | kinds caught |

v235: the picked item's detail sits beside the grid on a wide screen and at the bottom of the Bag on a narrow one, so it is always in view. The focus stays on what you pressed. Each opening starts with no search, every kind and no comparison.

| Detail | From |
|---|---|
| Line about the item | its own data: season and days for crops and seeds, season and difficulty for fish, the machine for artisan goods, energy and buff for dishes, the item's own text for rings, trinkets, books and tackle |
| Sells for | plain, fine, prime, heirloom (Stardew's 1, 1.25, 1.5, 2); materials and seeds are not shipped |
| Made from | dishes and crafted kit: each ingredient and how many you have |
| Used in | crafting recipes, dishes, tool upgrades |

Rarity is the item's quality (plain to heirloom) and, for fish, legendary. Kinds of item, not a separate rarity scale.

## Hints (v101)

For when you are stuck. Nothing here touches the economy.

| Part | Where | When |
|---|---|---|
| Hints tab | the journal (J) | always: up to three hints that fit the farm right now, most pressing first (data/hints.js) |
| Morning tip | the morning report | the most pressing hint, if any fits; off with Tips in the menu |
| Tool tip | a message | after three presses of Use on one tile with no message, sound or swing; once until something answers; off with Tips |

Hints in order: past midnight, out of energy, hurt underground, empty can, dry crops, ripe crops, produce not shipped by 5 pm, nothing planted yet, no seeds, a machine finished, something waiting in the kit, animals not petted, the Hollow not yet visited, winter with nothing growing, and a last one when nothing else fits.


v272 (roadmap 90a): in a fight (any mine floor, or creatures on your map) the stuck-tool tip stays quiet, and "+n item" notices are dropped (the items flying into the bag show them; finds, ladders and floor names still show).

## Shortcuts (v106)

Stardew counterpart: the large log in front of the hidden woods (a tougher axe, 8 hardwood). Ours needs the copper axe, our top axe.

| Shortcut | Between | Blocked by | To open | Gives |
|---|---|---|---|---|
| The ridge path | the town's east edge (row 4) and the mountain's west edge (row 10) | a fallen trunk on each side | copper axe, 20 hits (10 swings, 20 energy), from either side | 8 hardwood, 25 foraging XP; the path for good |

## Outdoor signs (v107)

| Map | Signposts | Notices |
|---|---|---|
| Village | east to the farm (its name), south to the beach, north to the town | a borrowed bucket |
| Town | south to the village, east to the ridge path (changes once cut) | a lost cat |
| The Wilds | west to the farm, north to Cragmoor, east to the railway | the Hollow |
| Brackenwood | north to the farm, west (worn away: the hidden grove) | mushrooms |
| Saltreach Beach | north to the village, east to the point (210) | the tide |
| Railway, hidden grove | back the way you came | |
| Cragmoor | south to the Wilds, east to the quarry, west to the ridge path (changes once cut) | thin ice |

## Small stories outdoors (v111)

| Map | Scenes (whose) |
|---|---|
| Village | a go-cart (Kit), a wheelbarrow and marrow (Nell; under sacking in winter), the fountain bucket planted with geraniums |
| Town | saucers for the lost cat by the tavern, the smith's quenching barrel (Corvin), school slates on a bench (Pell) |
| Saltreach Beach | a sandcastle (washed down in autumn, frozen in winter), a half-painted rowboat (Rook); 210: Rook's shed, the nets, a parasol, the driftwood fire, the wreck of the Patience, a rock pool (six lines, one a day), the light on the point, a spyglass (by the hour), a bottle (one letter a week) |
| The Wilds | a cold campfire and a pot marked H (Hale), a straw beehive (Ines; wrapped in winter) |
| Brackenwood | an unfinished painting on an easel (Esme), a survey stake (Tavi) |
| Cragmoor | a stool and flask by the lake (mittens by the ice hole in winter), an old ore cart (Nell) |
| Railway, hidden grove | an uncollected suitcase, a cairn with offerings |

## The town and the old wing (v108)

| Room | Restored | Bought from Ashgrove |
|---|---|---|
| (none yet) | boarded windows, rubble by the hall | |
| Larder | a vegetable planter by the hall | stamped crates there |
| Workroom | boards and rubble gone, flower boxes | boards and rubble gone |
| Fish tank | the village fountain runs | the same |
| Boiler room | chimney smoke; the cart line opens | the same |
| Vault | bunting along the eave | none |
| All five | a plaque with your name and farm | grey paint and the company board (from joining) |

The cart line (Stardew's minecarts, free): carts by the town hall, at the Hollow in the Wilds and in the quarry. Face one to choose a stop.

## Atmosphere (v72)

Nothing here is saved or touches the economy.

| Part | Where | When |
|---|---|---|
| Rain, storm, snow, mist | every open-air map but the Dunes | the day's weather |
| Lightning and thunder | open-air maps | storms, every 6 to 14 s |
| Waterfalls | mountain lake (7..8, rows 0 to 2), grove pool (6..7, rows 0 to 3), island pool (51..52, rows 0 to 2); solid rock beside each, up to 3 tiles a side (304: data/falls.js) | always; the rock changes with the season |
| Birds (4 a screen's worth of map, so 12 on the 40 x 28 village and mere since v195; fly off within 2.5 tiles) | farm, Wilds, village, forest, grove, mountain, beach, town, railway, island | before 7 pm, not in rain, storms or mist |
| Butterflies (4 a screen's worth of map, v195) | farm, Wilds, forest, grove, mountain, village | spring and summer, sunny, 8 am to 6 pm |
| Fireflies (10 a screen's worth of map, v195) | farm, Wilds, forest, grove, mountain | summer, from 8 pm, not in rain |
| Ambient sound | country, shore, town, cave, wind areas (data/atmosphere.js) | by time and weather |
| Light | all but caves and houses | violet dawn, golden hour 5 to 6:30 pm, night from 8 pm; roadmap 138b: darker from 2 am, darkest 3 to 5 am (0.76, never pitch black: your own pool stays near half), dawn greying in to 6 am |
| Indoor light (v100) | farmhouse, shed, cottages, buildings | rooms dim with the hour (at least half dark after 8 pm) and on wet days; hearths, stoves, lamps, lanterns, candles and the television light the room around them, fires flicker |
| Rain on windows (v100) | every window indoors, and two to four new ones on the farmhouse's north wall | while it rains outside that building's door (never in the Oasis or the casino); taps on the glass |
| Hearth crackle (v100) | within 7 tiles of a hearth, stove or range, a neighbour's or one you placed | always |
| Moving water (v102) | every open water tile ('O') | two ripples a tile drift and fade (3.2 s each); the frozen Wilds pond is still in winter |
| Glints (v102) | about 6 in 100 water tiles | sunny, 8 am to 6 pm, open-air maps |
| Rain rings (v102) | open water | rain (14 a second) and storms (28), up to 40 at once |
| Reflections (v102) | water within 3 tiles below anything drawn by its feet (player, neighbours, animals, pet, horse, trees) | always; 32% strength, 22% on the frozen pond, sway 1 px |
| Wind (v103) | every map without a roof, the Dunes too | strength by weather (sun 0.55, rain 0.75, storms 1, snow 0.5, mist 0.15) times a daily breeziness of 0.6 to 1.3; storms move faster |
| Swaying trees (v103, 281) | the map's trees, alders, fruit trees | crowns lean up to 2 px; a row of a wood leans 1 px together; trunks stay |
| Swaying grass (v103) | the farm's grass patches; tufts on about 8 in 100 open grass tiles elsewhere | tufts not in winter. Both rustle as you walk into them: pushed aside (3 px at the tips of the farm's grass, 2 px on a tuft), springing back over 0.7 s, with a soft brush (systems/rustle.js) |
| Clotheslines (v103) | village (2), town (1), beside the farmhouse (your shirt and trousers) | hems flap up to 2 px |
| Seasonal motion (v104) | open-air maps, from the map's tree tiles (fluff from open grass) | spring petals 2.5 a second, summer fluff 0.6, autumn leaves 4, winter snow clumps 0.5 (none on snow days); halved in rain, storms and mist; up to 40 at once; they rest 1.5 to 4 s on the ground |
| Lit windows (v105) | farmhouse, cottages, shops, guild lodge (glass on the building art) | from 6:30 pm; homes dark at midnight less up to 90 min (per building and day), shops 9:30 pm, hall 8 pm, picture house 11 pm, tavern 2 am, all less up to 90 min |
| Lamp posts (v105) | village (4), town (9) | 6:30 pm to dawn, light 3.5 tiles |
| Lantern light (v105) | placed lanterns on any open-air map | after 6:30 pm, light 3 tiles |
| Footsteps (v109) | under the player: grass, path, sand, stone (quarry, caves, stone paths), wood (indoors, the pier, wood paths), snow (winter outdoors), wet (rain outdoors); hooves on horseback | a step every 15 px walked (about 4 a second), the horse every 20 px; at the Effects volume (v342; Ambience before); Steps in the menu |
| Ground cover (v195) | every open-air map but the farm (and the island's plot), data/scenery.js COVER | in patches over 10 to 32% of open ground by map: flowers, clover, tall grass, pebbles (village, town, Wilds, mere, railway); ferns, mushrooms, fallen leaves, mossy stones (forest, grove); heather (mountain); shells, seaweed, driftwood (beach); dry scrub, small cacti, bones (Dunes, dig site); cracks (quarry); tropical blooms (island). By season: autumn turns half the flowers to leaves, winter leaves twigs in the snow. Walkable, drawn only |
| Scenery props (v195) | village, town, mere, grove, Wilds, forest, railway, mountain (data/scenery.js PROPS) | bushes, mossy boulders, stumps, woodpiles, hay, barrels and crates, flower planters, and small stands of trees on the widest open ground. Solid, never on anyone's spot (tests/scenery.test.mjs); blossom in spring, berries in summer, russet in autumn, snow in winter |
| Great trees (206) | every open-air map edged with trees but the maze (data/elders.js) | every other border tree, and the heart of deep thickets, 54 x 62 or 40 x 48 px (a small tree is 16 x 16); a glow colour per zone, faint by day, full after dark with a light of about 4 tiles; none beside a way out |
| Town sights (205) | town (data/vignettes.js, data/sights.js) | 24 things to look at; all of them read: 1 prize ticket, once (as for a finished request). Pip's papers: seven sights in the order of the riddles, from the book cupboard: 1 Hollow amber (80g), once, the counterpart of a secret note's buried treasure |
| Daily find (205) | town, behind one of its props, another each day | glints every 2.4 s; 20g (5 in 14), 50g (2), coal (3), hollow quartz (2), tarnished spoon (1), geode (1). Counterpart: the town bins searched each day |
| Looking at props (205) | town and village (data/scenery.js PROP_WORDS, PROP_NOTES) | every prop but trees has words, by season for its kind; 19 in the town have their own |
| Ambience volume (v100) | the menu's Ambience slider, 0 to 100% | Sound off still mutes it |
| Volume groups (v342) | Master, Music, Ambience (weather, wildlife, water, fire), Effects (tools, steps, fishing, fights), Interface (menu clicks), 0 to 100% each | Sound off mutes Ambience, Effects and Interface; Music off the music; per browser |
| Ambience layers (v342) | rain 70% (storm 100%, 25% indoors); wind 80% desert and quarry, 50% storm, 40% winter, 25% rain, 15% at night outdoors; surf 20 to 100% on the shore; cave hum 70%; waterfall and hearth by nearness | calls checked 4 times a second: birds 12% (wild) or 6% (town) by day out of winter and rain, crickets 50% on dry nights out of winter, an owl 0.8% on dry nights in the wild, gulls 5%, drips 8%, a far bell 0.4%, gusts 3% |


v276 (roadmap 92a): birds are drawn from birds.png and live a little: on the ground they peck in bursts, look up, turn and hop; within 2.5 tiles they take off and fly away through a full wing beat. Tamsin's two sheep and two cows in the village pen (data/ranch.js RANCH_PEN) walk at 7 px/s to a free spot inside the rails (systems/pen.js, PEN_LIFE). Scenery only: no friendship, produce or touch.

318: every tame animal (yours, Tamsin's, the horse, the pets, Pudding the village cat) is drawn in the same ten poses and passes the time the same way (data/beasts.js, systems/beastLife.js): it grazes and chews, stands, looks about, calls out and lies down, each kind with its own habits (`BEASTS.does`); it looks at you when you come close, and mostly rests from 7 pm. Looks only: no friendship, produce or timing changed. Coop and barn animals pick a spot clear of the others, up to three tiles below their yard on open, untilled ground; what they graze at night is still the yard's grass only.

v277 (roadmap 92b): ten species of five builds (data/atmosphere.js BIRD_SPECIES). Who is out (BIRD_PLACES, birdsFor) depends on the map's biome, the season and the weather:

| Where | Birds |
|---|---|
| Farm, village, town, railway | sparrow; robin (spring, autumn); blue tit (summer); crow (autumn, winter); bullfinch (winter) |
| Wilds, forest, grove | robin (spring to autumn); blue tit (spring, summer); sparrow; crow (autumn, winter); bullfinch (winter) |
| Mountain, quarry | goldfinch (spring to autumn); crow; bullfinch (winter) |
| Beach | gull |
| Mere | gull; blue tit (summer); robin (spring, autumn); bullfinch (winter) |
| Island | parrot, lorikeet, gull |
| Dig site | parrot, quail |
| Dunes | quail (the dunes keep clear weather) |

Storms keep every bird in; in rain and silvermist only the hardy ones (crows, gulls) stay out. Gulls glide between wing beats when they fly off. v278 (92c): a peck every 1.1 s (head down 0.35 s), in bouts of 2.5 to 5 s; birds land only on bare ground or low cover (no ferns, tall grass, heather, blooms, scrub, cactus, driftwood, bones, twigs or mushrooms). v279 (92d): wildlife is made for each map and day and then changes gradually: each bird flies off at its own moment between 18:30 and 19:00 (BIRD_DAY), none are out if you arrive later; when the weather turns, birds it does not suit fly off and, before dusk, new ones fly in and land; butterflies, fireflies and frogs fade in and out over 1.5 s with the hour and the weather. Roadmap 212: each species has its own drawing (birds.png, a row each, in full colour) in place of five tinted shapes; a peck bends for 0.07 s on the way down and up, and about one pause in ten a bird preens.

## Management tools (v71)
Data in `data/storage.js` and `data/crafting.js`; logic in `systems/storage.js`; dialogs and journal tabs in `ui/storage.js`.
| Part | Ours | Stardew counterpart |
|---|---|---|
| Chest | 50 wood; 36 kinds of item (our bag has no limit, so a slot is a kind) | Chest: 50 wood, 36 slots |
| Big chest | 120 wood, 2 copper bars; 70 kinds | Big chest: 120 wood, 2 copper bars, 70 slots |
| Wood sign | 25 wood; up to 40 letters of text | Wood sign: 25 wood, shows an item |
| Farm computer | 2 iron bars, a storm cell, 10 Hollow quartz; reports on the farm or greenhouse it stands in | 10 dwarf gadgets, a battery pack, 10 refined quartz |
| Lost and found | Town hall; keeps what a chest held when taken up | The mayor's lost and found box |
| Journal | Calendar, quests, live map, animals tabs | Calendar, quest log, map, animals tab |

## The arrival and the first week (v122)

Stardew's opening and first-week quests by role, in our own story. After the new game screen, three short pages: the cart drops you at the end of the east road, Bram meets you by the shipping bin he built, and tells you where the village and the Wilds are. Then one goal a day for seven days; goal n opens on day n and stays until done. The open goal leads the objective reminder and the journal; the story waits while one is open. Goals read the save, so one done early (say hello on day one) counts quietly and is skipped on its day. They guide only and pay nothing, like the story. roadmap 136b: each pays 100g (`FIRST_WEEK_PAY`, data/firstweek.js), 700g for the week, against Stardew's introductory quests (about 100g each, about 950g in all); paid as gold, not counted as a sale (`earned`). A goal done early pays on the morning its day opens, with its message; the week is over once every goal is done and paid. Save upgrade v19: goals an older save had done count as paid (`firstWeek.paid`), so no gold appears on load. The balance bot plays the week (it collects 500g: it never greets anyone or walks to town in its first week).

| Day | Goal | Done when |
|---|---|---|
| 1 | Break ground | a crop is planted on the farm |
| 2 | Water the rows | a planted tile is watered (rain counts) |
| 3 | Say hello | you have talked to any neighbour |
| 4 | Live off the land | any foraging or fishing XP |
| 5 | First sale | something is in the bin, or has been paid for |
| 6 | Into town | Hollowmere Town is on your map |
| 7 | The Hollow | floor 1 of the Hollow reached |

Saves from before v122: a farm already made has arrived (no scene); one past day 7 skips the week (save upgrade v2 in core/migrations.js).

## Bram's reckoning (v128)

Stardew's evaluation by role, Nuno's choices: Bram judges, on Stardew's categories, with a carved bin lid as the reward and a gem to ask again. On Spring 1 of year three (and the next morning for a farm already past it), after the morning report, Bram scores the farm and lights lamps on the porch, left of the farmhouse door.

| Points | Counted (Stardew counterpart) |
|---|---|
| 7 | Earned 50k, 100k, 200k, 300k, 500k (1 each) and 1,000,000g (2) |
| 2 | 36 skill levels in all, every skill at 10 (Stardew's 30 and 50 of 50, refitted to our six skills) |
| 3 | The museum complete, every fish caught, every recipe learned (stands in for the full shipment, which we do not track) |
| 4 | Married in a house built up twice, five and ten friends at 8 hearts, a devoted pet |
| 3 | The old wing restored (1), and by hand rather than by Ashgrove (2) (the community centre and its ceremony) |
| 2 | The Sunken Cavern opened, Rook's boat mended (Stardew's two keys; the boat stands in for the rusty key) |

Lamps: under 4 points 1, 4 to 7 two, 8 to 11 three, 12 or more four. Four lamps carve the bin lid: a gleamfruit (750g) in the bag every morning from then on. Below four, give Bram a starstone (the 750g gem, Stardew's diamond) and he looks again the next morning. The balance bot does not load the reckoning: it needs the museum system, which the bot leaves out (v68), so loading it would change the bot's rolls without telling us anything. Played by hand with the museum loaded, the bot's farm scores 8 points, three lamps, on day 225, which earns no lid.

## The valley's hopes (roadmap 209)
A sense of direction the player chooses, not a list of instructions. Data in `data/hopes.js`; logic in `systems/hopes.js`. Stardew's counterparts: the Junimo note and Willy's letter, which show a big goal and leave the rest to you. No prices or rewards change.

| Hope | Opens | Progress on the Goal line |
|---|---|---|
| Bring the old wing back | The coach to the Dunes and the picture house; the workroom mends the quarry bridge, the boiler room opens the mine carts | bundles of 20 (rooms of 5 on Ashgrove's route) |
| Mend Rook's boat | The island | the first of hardwood, umbrite bars and storm cells still short |
| Open the sealed door | The Sunken Cavern | deepest floor of 80 |
| Raise the old greenhouse | Any crop in any season | gold of 35,000g |

- Tavi's scene, *The pencil marks*, plays the first morning from day 8, once, with the hopes still open (not the greenhouse). It shows each place and what lies behind it, then asks; skipping stops at the question. "No hurry" is an answer.
- The one chosen is the tracked objective (`G.S.journal.track`, `hope:<id>`). It can be changed in the journal, at the old wing and at the boat.
- The morning after the wing, the boat or the door comes true, and with nothing tracked, Tavi asks again (the greenhouse included).
- Places shown in a scene do not count as found, and a farm saved meanwhile is saved where you stand.
- In the Quests tab the hopes stand in for the story steps they cover; the Story tab still lists all ten.

## Journal, quests and map (v114)
The journal (J) opens on Quests. Data in `data/journal.js`; logic in `systems/journal.js`; tabs in `ui/journal.js`. Mechanics after Stardew's journal and map; the main line, landmarks and wording are ours. No prices, energy or keys change.
| Part | Ours | Stardew counterpart |
|---|---|---|
| Main and optional | Main: the next step of the valley's story. Optional: board requests, the special order, Sable's challenge, each with where to go and what it pays | Story quests and help-wanted quests in one log |
| The story | Ten steps, checked against the save: first harvest, meet Ines, Bram, Odile and Tavi, find the town, Hollow floor 20, a room of the old wing, the sealed door (floor 80), the whole old wing, the dunes, Rook's boat, the island | The Community Center, the desert bus, Willy's boat as the long arc |
| Completed | The last 40 finished quests with their dates, and totals of board requests, orders and challenges | Completed quests drop off the log |
| Track | Track one objective: the HUD's Goal line shows it first, as Tracking; stops when it is done | None in Stardew (the 1.6 HUD has no tracker) |
| Story so far | Read from the save: your farm, pet and horse, spouse or engagement, who you are seeing, children, close friends (6 hearts), old wing rooms and route, the Hollow and the cavern, the boat and the bridge, shortcuts, the museum, notes, the last four festival results | None |
| Discoveries | Places found, recipes (named), fish kinds, secret notes | Collections tab |
| People | Every neighbour: met or not, hearts, single, dating, engaged, married, roommate or friend, where they are now | Social tab |
| Map | A drawn pixel-art map of the valley (141): each place found shows its ground and what stands there, joined by roads (the boat and coach dashed), with its name, quests (!) and pins; places not found lie under fog with a "?". Below 600 px the names hide and a two-column list of found places shows under the map (140b). Pick a place for its landmarks, who is there, its quests and pins | The world map, which shows every place from the start |
| Places found | On first entering an outdoor place (rooms count as the place outside), with a message | None |
| Quest markers | On or off in the Map tab (kept in the save); the tracked objective's place underlined | None |
| Pins | Up to 12, each a note of up to 24 letters, on found places; removed one at a time | None |

## Minigames and theatre (v70)
Stardew 1.6 by role, original names, films and games. Data in `data/theatre.js`.
| Part | Ours | Stardew counterpart |
|---|---|---|
| Picture house | Town lower lane, built when the old wing is whole (either route); 9:00 to 21:00, shut on festivals; a showing takes 2 hours | The movie theater after the Community Center or Joja; 9:00 to 21:00 |
| Tickets | 1,000g each; you once a day, each neighbour once a week | Ticket and invitation 1,000g; each villager once a week |
| Films | 8, one a season, a second set in even years; kinds: drama, comedy, adventure, romance, nature, mystery, spooky | 8 films rotating by season and year |
| Guest friendship | Film loved 80, liked 40, disliked 0; snack loved 20, liked 10, disliked 0 (100 a heart) | 200, 100, 0 and 50, 25, 0 (250 a heart) |
| Snacks | 8, 50g to 200g, kinds salty, sweet, drink, fresh | Concessions, 30g to 250g |
| Arcade | Crow Patrol and Lantern Run in the tavern, free; best scores kept; a prize ticket the first time past 2,000 and 1,500 | The Saloon's two cabinets, no rewards |

## Economy extras (v69)
Stardew 1.6 by role, original names. Data in `data/market.js`, the ranch's hours in `data/town.js`.
| Part | Ours | Stardew counterpart |
|---|---|---|
| Travelling cart | Odile's wagon, forest (12 to 14,3 since 338), Fri and Sun 6:00 to 20:00; 10 goods (crops, forage, fish, artisan goods, fruit, dishes), 1 to 5 of each, at the higher of 100 to 1,000g or 3 to 5 times sell | The travelling cart, same days, hours and price rule |
| Bookseller | The Paper Lantern in town (21 and 22,10 since 338), days 5 and 19 of each season, 9:00 to 17:00; skill books 5,000g, the primer 15,000g, power books 20,000g (not once read) | The bookseller's visits and stock |
| Ranch counter | Tamsin's Ranch Supply in town, 9:00 to 16:00, shut Mon and Tue; feed 50g, hay 50g, pail and shears 1,000g, auto-petters 50,000g (149), animals at their coop and barn prices, new animals in stock with each upgrade | The animal shop |
| Prize tickets | 1 per delivered board quest and per finished special order; a bag item, never shipped | Prize tickets from help-wanted quests and orders |
| Prize machine | By the town hall; 1 ticket a turn; 10 prizes in a fixed order: mystery box, 5 copper bars, 3 frost geodes, 2 mystery boxes, 5 iron bars, energy tonic, 3 magma geodes, 3 mystery boxes, 3 gold bars, a starstone | The prize machine's set sequence |
| Mystery boxes | 0.4% per gather, and from the machine; opened from the bag: coal, copper, iron, geodes, hardwood, cloth, heartstone, starstone or a skill book | Mystery boxes |

## The museum and collections (v68)
Stardew by role, original names. Data in `data/museum.js`.
| Part | Ours | Stardew counterpart |
|---|---|---|
| Museum | Hollowmere Museum in town, 8:00 to 18:00 every day; 15 artifacts + 8 gems | The museum, 8:00 to 18:00; 42 artifacts + 53 minerals |
| Artifacts | Sell 20g to 500g (sea glass 20, spoon 25, sherd and flint 40, doll 60, fossils 80 to 100, tablet 200, elder egg 350, sun mask 500) | Glass shards 20, rusty spoon 25, arrowhead 40, ancient doll 60, nautilus 80, bone flute 100, elvish jewelry 200, dinosaur egg 350, golden mask 500 |
| Artifact spots | One a morning each in the Wilds, beach, forest, mountain; hoe, 2 energy; per-map loot with geodes; elder egg 2% | Artifact spots, per-location loot |
| Geodes | 8% chance of an extra artifact (bell, tablet, mask) | Artifact troves, omni geodes |
| Rewards | 5: 10 strong growth tonic; 10: steel sprinkler; 15: 10 heirloom booster; 20: 2 steel sprinklers; 23: a wishfruit | Curator rewards by count; a stardrop for the full collection |
| Secret notes | 8; 15% per spot dug, 2% per forage pick; notes 3 and 6 mark buried treasure (starstone, sun mask) | Secret notes and their treasures |
| Achievements | 16: earnings 15k/50k/250k/1M, fish 10/all, museum 10/all, hearts, 10 recipes, Hollow floor 100, skills at 10, all notes. No rewards | Greenhorn to Millionaire, Ol' Mariner, Treasure Trove, friendship, Cook, The Bottom, mastery |
| Completion | Museum 15, fish 15, friendship (8 hearts each) 15, skills 15, recipes 10, achievements 20, notes 10 | The perfection tracker |

The wishfruit from the museum is a sixth source (Stardew has seven stardrops).

## The island grown (274)

Role: Stardew's island as a whole, a late area worth going back to. Map 60 x 44 (was 24 x 16; the landing kept in its corner), dig site 36 x 24. It is Summer there all year: no snow, summer music of the leaves, palms (data/maps.js `warm`, `palms`; data/weather.js `seasonIn`, `skyIn`).

| Thing | Numbers | Stardew counterpart |
| --- | --- | --- |
| Tide | the islet's stones are bare 1 pm to 6 pm, and wait for anyone still out there | none; ours |
| Pilots' Court | four stone birds, turned a quarter a press; all four right opens it: 5 nuts, 2 Hollow amber, 1 frost tear, once | the island's larger puzzles, 5 walnuts |
| The pilot's log | 5 pages in tins: 3 nuts, and Rook's boat is free from then on | the journal scraps |
| Sights | all 10 on the island and the dig site read: 2 nuts | small finds, 1 to 3 walnuts |
| Daily trail | six routes, by day; 1 nut and one of firewort (4 in 14), milk husk (4), moon orchid (3), geode (2), Hollow amber (1) | repeatable walnuts for the shop |
| Camp | 20 nuts; sleep there and wake there at 6 am. Passing out still takes you home | the island farmhouse, 20 walnuts |
| Forage | 4 a day east of the landing: milk husk 100g, moon orchid 80g, firewort root 60g | coconut 100g, summer flowers, ginger 60g |
| Fish | firefin 100g, lantern ray 180g, any season, only here, with the sea's summer fish | lionfish 100g, stingray 180g |

Nuts found once (data/nuts.js NUT_SOURCES, which Tuppence reads out): beach digs 8, crops 5, fish 3, four puzzles 2 each, the court 5, the log 3, sights 2, the peak 7, the dig site 3: 44. What can be had before the bridge covers the bridge and the peak (tests/island.test.mjs).

## The Smoke Peak and the island's puzzles (v67)

The island's dungeon (Stardew's volcano dungeon by role; Nuno chose to run it on the mine engine). A cave mouth at the top of the island; the parrot opens it for 5 nuts. Ten floors, rebuilt each visit like the Hollow's: 6% lava (solid), rocks 20% cinder, 8% umbrite, 12% gold, the rest stone; the Ember Vent's monsters at strength 100 + 3 per floor (between the cavern and the vent), 7 to 12 per floor; loot chests as in the cavern. Floors 2, 4, 6 and 8 give a nut with their first ladder; floor 10, the summit, is a quiet room with a cache of 3 nuts. The ladder up, or fainting, brings you out at the cave mouth.

Hidden puzzles, 2 nuts each, once (Stardew's island puzzles give 1 to 5 walnuts):

| Puzzle | Where | Solve |
|---|---|---|
| Shell chimes | three shells on the beach | strike them smallest to largest; a wrong shell starts over |
| Dry basins | three stone basins west of the farm | water all three with the can on one day |
| The altar | east of the pond | leave a gleamfruit on it |
| The lantern | south of the path | light it with 1 coal after 8:00 pm |

274: 44 nuts are found once (the table under The island grown); the bridge takes 10, the peak 5, the camp 20, and the daily trail gives one more a day.

## Tide nuts (v66)

The island's own currency, found and never bought (Stardew's golden walnuts; Nuno chose a found nut). Each source gives its nuts once:

- 8 hidden dig spots on the island's sand (274; was 4) (a small cross in the sand): dig with the hoe, 1 nut each.
- The first harvest of each of 5 different crops on the island farm, 1 nut each.
- The first 3 fish caught in the island's waters (sea fish), 1 nut each.
- The dig site's first 3 digs, 1 nut each.

Nuts open the old bridge east to the dig site (10 nuts, Stardew's dig site bridge), where 6 fresh dig spots each morning (274; was 4) give a geode (35%), a frost geode (20%), Hollow quartz (20%), Hollow amber (15%) or a frost tear (10%). The island trader takes nuts: 10 heirloom boosters 3, 10 strong growth tonic 2, 5 gleamfruit seeds 2, a steel sprinkler 5, the palm-leaf hat 10 (once). That is 15 nuts from this part; the dungeon and puzzles (27d) add more.

## The island (v65)

Rook's old boat is moored along the beach pier (three tiles, any of them answers; 210: she looks derelict until mended). Repair it with 200 hardwood, 5 umbrite bars and 5 storm cells (Stardew's boat: 200 hardwood, 5 iridium bars, 5 battery packs), then Rook sails you to the island and back for 1,000g, 9:00 am to 5:00 pm. The island's grass can all be tilled, and crops there ignore the seasons (Stardew's island farm); a pond fills the can. The nut currency, trader and dig site come in 27c, the dungeon and puzzles in 27d.

## The dunes (v64)

Once the old wing is restored, a coach leaves from the east end of the town lane, 10:00 am to 5:00 pm, for 500g; the ride home is free (Stardew's bus to the Calico Desert). The dunes have:

- The Oasis (Salma, Stardew's Sandy): ruby stalk seeds, sold nowhere else (100g, 13 days, sells 220g, spring; Stardew's rhubarb), honey cake 300g and bait 5g.
- The desert trader: one barter a day, a different deal each weekday (5 Hollow quartz for a frost tear, 3 iron bars for a gold bar, 10 cinder shards for 3 geodes, 3 sea coral for 50 bait, 2 gold bars for an umbrite bar, 3 dune darters for 5 strong growth tonic, a stinger carp for 5 heirloom boosters).
- The Gilded Dune, a casino (Stardew's Club; Nuno chose to include it): club coins at 100 for 1,000g, never bought back. The slot machine takes bets of 10 or 100: three cherries pay 4 times the bet, bells 10, stars 18, moons 40, sevens 100, and two cherries 1.5; it returns about 93% of what goes in. The prize counter: the dealer's hat (8,000 coins, once), 20 strong growth tonic (1,000), 20 heirloom boosters (1,500), a gem copier (12,000).
- An oasis pond with two desert fish, any season: the dune darter (75g, difficulty 3) and the stinger carp (150g, difficulty 5), Stardew's sandfish and scorpion carp.

### The open sands and the Sun Vault (roadmap 276)

The map is 72 x 48 (data/dunes.js); the old 24 x 16 screen is its north-west corner, tile for tile, and no creature comes in there. East and south of it, in any order:

| Place | What you do | Gives |
|---|---|---|
| The Mirror Court (north-east) | Five bronze mirrors, each turned one way or the other, walk a beam of sun to a stone eye; only from 6:00 to 18:00 | the day disc |
| The Ribs (south-west) | Reach into the skull: three waves rise between the ribs (3 scuttlers; 2 scuttlers, 2 wraiths; a bull, 2 wraiths). Leaving starts it over | the bone disc |
| The Three Sisters (south-east) | Three stones say where to dig, and one lies: the eldest's row crosses the youngest's column. The hoe, 2 energy a dig | the deep disc |
| The Buried Gate (middle) | Takes the three discs, then stays open | the Sun Vault |
| The Far Well (south-west of the gate) | Rest, once a visit | full health |

The Sun Vault (36 x 30): one beam and five mirrors light three stone eyes, each opening a door. West: a rune tablet and 3 amber gems. East, with 3 wraiths: an umbrite bar and 2 ember quartz. North: the last hall, three waves (4 wraiths; 3 scuttlers, 2 wraiths; 2 bulls, 3 wraiths), then the hoard: a sun mask, 3 umbrite bars, and the driver's token (the coach is free, at any hour).

Why go back: 4 desert forage a day (prickle fruit 75g, dune date 100g: Stardew's cactus fruit and coconut), 5 dig marks each morning (geodes, quartz, amber, now and then a relic: Stardew's artifact spots), a cache in one of six nooks each week, 8 to 10 creatures by day, 6 to 8 wraiths more from 20:00. The token stands for Stardew's desert totem and obelisk; the discs for its Skull Key chain.

Creatures are the Cavern's, whose stats grow with depth: they have floor 70's strength on the sands and floor 100's in the vault, at 0.6 of its health and 0.8 of its damage. `node tools/delve.mjs --zone dunes` and `--zone sunvault` (20 visits each, the fast player): early gear finishes the sands about half the time and never the vault; mid gear 20 of 20 and 19 of 20, on about 5 of its 6 dishes in the last hall; late gear all, on about 2.

### The Sunless Stair, the wind and the pages (roadmap 279)

`data/sunstair.js`, `data/dunewinds.js`; `systems/sunstair.js`, `systems/dunewinds.js`. Stardew counterparts: the Skull Cavern (a harder place behind the desert's door that is different each time), the Volcano Dungeon (a short run of floors to a prize), Lost Books and the Journal Scraps (pages found by digging that lead to treasure).

**The Stair.** Down from the vault's last hall once the hoard is opened. Twelve halls, 20 x 11 of floor, the same for everyone in a week and new each Monday (`hallOf(week, n)`: built backwards from its answer, and checked: solvable, not solved as found, every piece can be walked to).

| Hall | Mirrors on the way | To spare | Glass eyes | Dead | Their health, damage (of floor 100's) |
|---|---|---|---|---|---|
| 1 | 3 | 0 | 0 | 2 | 0.48, 0.68 |
| 2 | 3 | 0 | 0 | 3 | 0.51, 0.71 |
| 3 | 3 | 1 | 0 | 3 | 0.54, 0.74 |
| 4 | 4 | 1 | 1 | 4 | 0.57, 0.77 |
| 5 | 4 | 1 | 1 | 4 | 0.60, 0.80 |
| 6 | 4 | 1 | 1 | 5 | 0.63, 0.83 |
| 7 | 5 | 2 | 1 | 5 | 0.66, 0.86 |
| 8 | 5 | 2 | 2 | 6 | 0.69, 0.89 |
| 9 | 5 | 2 | 2 | 6 | 0.72, 0.92 |
| 10 | 6 | 2 | 2 | 7 | 0.75, 0.95 |
| 11 | 6 | 2 | 2 | 7 | 0.78, 0.98 |

- An eye of glass lets the light through; the last eye is stone and stops it. All must be lit at once.
- The beam hits what stands in it every half second: the dead for 14, others for 5. It does the same in the vault and in the Mirror Court.
- Halls 3, 6, 9 and 12 are landings: a chest a week each (bars, geodes, gems, runes), and halls 4, 7 and 10 become places to start from.
- **The Sunless King** (hall 12; in art of his own, `art/guardians/sunlessking.png`): nothing hurts him in the dark. In the beam he can be struck for 6 seconds (8 before 321), on his knees where he is and hurting nobody (294); then he turns a mirror on the beam's way, throws his dark over the one beside the sun (no light past it until a farmer works it, which clears it and does not turn it), is dark again, and for 3 seconds the light does not take. **His blow** (321), every 5.5 seconds while he is dark, sooner at the last: the dark gathers round a farmer in a ring 34 px wide from the middle, follows for 0.6 seconds, settles, and closes 0.8 seconds later for 1.4 of his damage; 2, 3, then 4 rings by stage. Nobody standing in the beam is hurt by it. Measured with simulated players on the same kit: a quick one loses about 40 health and a clumsy one about 110 over the fight (9 and 90 before), in about 60 and 85 seconds (43 and 66 before); the Rootgnawer costs a clumsy one about 110. At two thirds and at one third of his health he calls three of the dead. Health 450, damage 25 (the Tomb King 900 and 26, who can be struck all the time); his touch frightens you. The first time, he leaves the **Sunbrand** (sword, damage 40, the best there is; between Stardew's obsidian edge and lava katana). It does not drop elsewhere.
- Leaving or fainting is out: the hall you were in is not kept, only the landings.
- `node tools/delve.mjs --zone sunstair`, all twelve on one ride (12 to 14 visits, stop and push alike): early gear ends about hall 5 or 6, mid gear about 10 or 11, late gear reaches the King every time and beats him about two times in three. Starting from a landing is easier.

**The wind.** One day a week, Tuesday to Sunday, the same for everyone (`windDay(week)`); Salma foretells it. That day: no beam in the Mirror Court, the night's dead by day, you walk 10% slower past the ridge, 4 more dig marks, and a lost wagon at one of three places with goods worth about a cache.

**The pages.** Eight, always found in order: every cache, wagon and landing holds the next one, a dig mark 3 times in 10. Salma keeps them to read again. With all eight, dig at the middle sister's feet for the **Noon ring** (weapons hit 15% harder from 6 am to 6 pm; Stardew's ruby ring is 10% all day).

## Sable's challenges (v62)

From Spring 1 of the second year, a stranger called Sable sits in the corner of the Lantern (12:00 pm to midnight): Stardew's Mr. Qi. Each week he offers two challenges, harder and longer than the board's orders, paid in moonstones, a currency only he takes (Stardew's Qi gems; Nuno chose a new currency here).

| Challenge | Asks (any of the kind) | Days | Moonstones |
|---|---|---|---|
| A mountain of produce | 200 crops | 14 | 15 |
| The full net | 50 fish | 14 | 10 |
| A gem for every finger | 20 gems | 14 | 15 |
| The artisan's trial | 50 artisan goods | 14 | 20 |
| A banquet for strangers | 20 dishes | 14 | 25 |
| The orchard's whole crop | 100 fruit | 14 | 10 |

The moonstone shop: 10 heirloom boosters 2, 10 strong growth tonics 2, 30 bait 5, 10 great bombs 5, a gem copier 15, Sable's mask (a hat, once) 25 (Stardew's Qi gem shop by role: deluxe fertilizer, hyper speed-gro, magic bait, a cask, his own hat).

## Special orders (v61)

From Autumn 1 of the first year the quest board also posts special orders (Stardew's special orders board, from Fall 2). Each Monday two are offered; take one at a time and hand in what it asks for before it runs out, a few at a time if you like. A finished order pays its gold and 100 friendship points (one heart) with the villager who asked; a missed one simply lapses.

| Order | Asks | Days | Pays |
|---|---|---|---|
| Odile: fish for the pier supper | 10 fish, any kind | 7 | 1,500g |
| Ines: honey for the market | 10 meadow honey | 7 | 1,800g |
| Bram: hardwood for the bridge | 50 hardwood | 14 | 2,500g |
| Corvin: iron for the forge | 10 iron bars | 7 | 2,500g |
| Hob: eggs for the kitchen | 20 eggs | 7 | 1,200g |
| Maren: herbs for the clinic | 10 forage, any kind | 7 | 1,500g |
| Tavi: stones for the survey | 5 gems, any kind | 14 | 2,500g |
| Pell: vegetables for the school | 30 crops, any kind | 7 | 1,500g |
| Esme: fruit for a still life | 15 fruit, any kind | 7 | 1,500g |
| Rook: gel for the hull | 50 slime gel | 7 | 1,500g |

## The old wing (v60)

Behind the clerk's desk at the town hall (open 9:00 am to 5:00 pm), "The old wing" opens five rooms of bundles: Stardew's Community Center, scaled from six rooms and 30 bundles to five and 19. A bundle takes one of each item listed (or the amounts given); items can be given a few at a time. A finished bundle leaves its reward; a finished room adds 5,000g. When every room is restored, the coach road and the harbour reopen (`G.S.restore.done`), the way to item 27.

| Room | Bundles (items) | Rewards (Stardew's in brackets) |
|---|---|---|
| The larder | Spring crops (turnip, lettuce, fava bean, carrot); summer crops (cherry tomato, sweet pepper, radish, melon); autumn crops (sweet corn, celeriac, pumpkin, red onion); farmyard (milk, egg, wool, duck egg) | 20 growth tonic (20 speed-gro); iron sprinkler (quality sprinkler); bee box (bee house); cheese vat (cheese press) |
| The workroom | Spring, summer, autumn and winter forage (3 or 4 each); construction (99 wood, 99 stone, 10 hardwood) | 30 wild seeds of the season each (the same); charcoal kiln (the same) |
| The fish tank | River fish, sea fish, lake fish (4 each); prize fish (golden carp, lantern koi, spiny blowfish) | 30 bait, a spinner (5 dressed spinners), 30 bait, 15 bait (a dish o' the sea) |
| The boiler room | Blacksmith (copper, iron, gold bar); geologist (Hollow quartz, Hollow amber, frost tear, cinder shard); adventurer (99 slime gel, 10 coal) | furnace (the same); 5 geodes (5 omni geodes); 5 great bombs (a magnet ring) |
| The vault | 2,500g, 5,000g, 10,000g, 25,000g | 3 honey cakes (3 chocolate cakes), 30 rich soil booster (30 quality fertilizer), lightning rod (the same), gem copier (crystalarium) |

Ashgrove Trading Co. (Stardew's Joja route): a 5,000g membership closes the bundles for good, then each room is rebuilt for gold with no bundle rewards: the boiler room 15,000g, the fish tank 20,000g, the workroom 25,000g, the larder 35,000g, the vault 40,000g (Stardew: minecarts, panning, bridge, greenhouse, bus).

## Quality and fertilizer

| Tier | Price | Colour |
|---|---|---|
| Plain | x1 | |
| Fine | x1.25 | silver |
| Prime | x1.5 | gold |
| Heirloom | x2 | violet |

- Crops (Stardew formula): prime chance = 0.2 x level/10 + 0.2 x booster x (level + 2)/12 + 0.01; fine = min(0.75, 2 x prime); heirloom = prime/2, only with the heirloom booster. At level 0 without booster 98% plain; level 10 with the heirloom booster about 40% heirloom.
- Forage, eggs and milk: prime level/30, fine level/15 (foraging and ranching levels).
- The bag keeps totals; anything that takes items without choosing uses plain ones first. Shipping pays per tier; contests enter the best one.

| Supply | Price | Effect |
|---|---|---|
| Soil booster | 100g | Quality level 1 |
| Rich soil booster | 150g | Quality level 2 |
| Heirloom booster | crafted: 5 iron, 10 gel | Quality level 3, allows heirloom |
| Growth tonic | 100g | 10% faster growth |
| Strong growth tonic | 150g | 25% faster growth |
| Mulch | 100g | 33% chance to stay watered overnight |
| Thick mulch | 150g | 66% chance to stay watered overnight |

Stardew counterparts: basic, quality and deluxe fertilizer; speed-gro and deluxe speed-gro; basic and quality retaining soil.

## Sound

- v343 (roadmap 119b): music by place and region. A place is the map, or in the Hollow's map the zone (the Hollow, the Sunken Cavern, the Ember Vent, the Smoke Peak); each belongs to a region: farm, house, village (and town, cottages, the maze), forest, beach, mountains, wilds (Ashgrove), duskmarch (Gloamwood, the Tangle, Mournfield), mines (the Hollow, the Cavern, the Vent), caves, sacred (shrine, crypt), island (the island, the dig site, the Smoke Peak), desert (the Dunes, the Oasis, the casino), tavern, shops. Specificity weights: festival or cutscene 64, place 32, region 16, weather 8, time 4, season 2, so a place's own track beats any variant of its region's. The special layer is gone (places do its job). Own tracks: Gloamwood, the Tangle, Mournfield (and Mournfield at night), the Hollow by depth (HOLLOW_DEPTHS: floors 1 to 39, 40 to 79, 80 and deeper; a track's `floors` adds 8 to its specificity), the Sunken Cavern by depth (CAVERN_DEPTHS, worked out from VENT.doorFloor and the umbrite curve: floors 1 to 9, 10 to 24, 25 and deeper; v389: by its bands, one track each, data/sunken.js CAVERN_BANDS: the Drifts 1-10, the Buried Streets 11-20, the Umbrite Veins 21-30, the Drowned Necropolis 31-40, the Abyss 41 and down), the Ember Vent and the Smoke Peak by climb and top room (VENT_DEPTHS, PEAK_DEPTHS: floors 1 to 9, then the forge room or the summit on 10; v393: by band, from data/climbs.js: the Slag Galleries 1-4, the Bellows 5-9, the forge 10; the Ash Slopes 1-4, the Smoke Crown 5-9, the summit 10), the Sunken Cavern, the Ember Vent, the island, the dig site, the Smoke Peak, the Dunes, the casino, the Oasis, the museum, the picture house (the other shops share one). Every track has a `brief` for the composer. Rotation is by time: after 300 s of play (`rotateAfter`), at the end of a loop, another track that fits as well takes over. Every place has music of its own or its region's (a test).
- v318 (roadmap 110): dynamic music. src/data/musicTracks.js registers every track (id, name, file, category, location, season, weather, time, festival, cutscene, priority, weight, volume, gain, loop, plays, and its generator recipe). systems/musicDirector.js turns the game state into a context and picks: the first active layer of menu, cutscene, event (a festival open on its map), boss (an elite within 14 tiles in a fight), combat (an awake monster within 7 tiles; it ends 4 seconds after the last leaves), fishing (reeling), special place, location, season, default; within it the most specific fitting tracks (weights: festival or cutscene 32, location 16, weather 8, time 4, season 2), the highest priority, then a weighted draw avoiding the last 4 tracks. A fitting track keeps playing; a place's last track returns after an override if it still fits; after `plays` loops (3) another of its kind takes over. Locations: farm, house, village (and town, cottages, the maze), forest, beach, mountains, wilds, mines, caves, tavern, shops, secret (shrine, crypt, Mournfield), faraway (desert, dig site, island, Oasis). Times: morning from 6, afternoon from 12, evening from 17, night from 20. Weather volume: rain 0.85, storm 0.7, snow 0.9, mist 0.8; night 0.55 unless the track is a night track. audio/music.js crossfades (2 s, 0.8 s for combat and fishing), ducks under stingers (game over on fainting, victory on an elite, discovery on a new place), and plays a track's recipe while its file loads or if it is missing. 137g: a credits layer comes first, while the credits roll (data/credits.js, ui/credits.js) from the title screen's Credits button or after Bram's reckoning; the credits track plays then and only then.
- v342: sound files are in folders by kind (music by place or purpose, ambience, environment, sfx with footsteps), named `<what>_<NN>`; a sound can be a pool of recordings (v343: footsteps: four per surface; birdsong: four; hoe, watering can, axe, pickaxe, weeds, thunder, rain taps, crackle, drips: three). Ambience is chosen by the rules in src/data/ambience.js. Thunder stays with the lightning (an effect), not an ambience call.
- v317: every sound is a file in assets/audio/ (music, sfx, ambience, footsteps), named for what it does and listed in src/data/audio.js; replacing one is saving over it (assets/audio/README.md). The shipped files were recorded from the game's own generators (tools/render_audio.mjs), so the game sounds as before. Short sounds load when audio opens; music and ambient loops when first heard. Until a file is ready, or if it is missing, the generator plays instead.
- Before v317 every sound was generated with Web Audio at runtime: oscillators and filtered noise. The generators remain as the fallback.
- Effects follow game events (tools, pickups, fishing, coins, level-ups, doors, dialogs). Music is a melody and bass loop generated from a fixed seed per mood (data/music.js): Spring, Summer, Autumn, Winter, the mine and festival days. Music drops to 55% after 8 pm.
- Footer toggles for sound and music, M mutes both; stored per browser, not in the save.

## Save files

- v127: three farms per browser. Farms in the menu lists them (farm and farmer name, date, gold); picking another saves this farm and loads that one, or opens the new game screen if its slot is empty. Each farm has its own save, morning copy and export. The game reopens on the farm last played. Saves from before v127 are farm 1.
- v121: the game installs from the browser and plays offline once it has loaded online. The installed game uses the same browser storage, so it is the same farm and the same morning copy.
- The game autosaves to this browser on sleep and when the tab is hidden. v118: if a save fails (storage full or blocked), a message says so and suggests exporting.
- 195: Earlier copies (Menu, Saves), per farm slot: the five mornings before this one, and the last three farms replaced by starting over, a loaded file or an earlier copy. When storage is full they go first, oldest first. From day 8, and then every 28 days since the last file or offer, the morning report offers a copy as a file.
- v118: going to bed also keeps the farm as it is that morning. Back to this morning (menu) loads it after a confirmation, and the game loads it by itself if the live save is missing or damaged. Starting a new farm, finishing the new game screen or loading a save makes that the morning's copy. A late-game save is about 35 KB, so the copy costs little.
- Export save downloads `hollowmere-<season>-<day>-year-<n>.json` ({ game, version, saved, S }). Import save reads one back, shows its date and gold, and replaces the current farm only after confirmation. Files from older versions load like old saves.

### The Sunken Cavern (v38)

Stardew's Skull Cavern by role, reached from the Hollow instead of a desert (the desert comes with item 27). A sealed door on Hollow floor 80 opens it; after that the Hollow's entrance offers it too. Every visit starts at floor 1.

| | Value | Stardew |
|---|---|---|
| Strength | cavern floor n fights like Hollow floor 100 + 2n | Skull Cavern is harder than the mines' bottom |
| Monsters | 6 a floor, up to 14; sand wraith (walks, 30+ health, 25 XP), scorch rex (flies, 30 XP), plus bats, bone walkers, serpents | mummies, pepper rex, serpents, bats |
| Rocks | 40% of floor tiles; 18% gold, iron 15%, umbrite 2% rising to 12% by floor 25 (v385: gold 30%, umbrite 2% + 0.8% a floor up to 22% by floor 25) | iridium grows with depth |
| Shafts | the ladder rock is a shaft 25% of the time: drops 3 to 8 floors, costs 10% health | shafts drop 3 to 15 floors |
| Chests | 6% of floors: geodes, gold or umbrite bars, coal, bombs, a gem or the Dune blade | treasure floors |

| Item | Sell | Stardew |
|---|---|---|
| Gold ore (rock hp 4) | 25g | gold ore 25g |
| Gold bar (5 ore, 1 coal) | 250g | gold bar 250g |
| Umbrite ore (rock hp 6) | 100g | iridium ore 100g |
| Umbrite bar (5 ore, 1 coal) | 1,000g | iridium bar 1,000g |

- Gold rocks also appear on Hollow floors 80 and deeper (8% of rocks; Stardew's gold from floor 80).

#### The ladder in every mine (v384, roadmap 122d)

Stardew's ladder rule (data/minerals.js LADDER_CHANCE), in the Hollow, the Cavern, the Vent and the Peak: each rock the ladder could hide under shows it with a chance of 2% + the day's luck / 5 (luck -0.1 to 0.1) + 4% once every creature on the floor is down, besides the rock it hides beneath (Stardew's 1 / stones-left term). The roll is seeded by floor and day. Rocks it may never hide under (in sealed pockets, on ice) never show it. Measured with tools/delve.mjs (starting gear, 40 days): a Rootways floor takes 13 rocks to find the ladder (worst tenth 35) instead of 25 (54), and a first day reaches floor 9 instead of 5, for the same ore. Mid gear in the Drifts: 15 rocks (worst tenth 36) instead of 42 (117), and 45 minutes a floor instead of 114.

#### By depth (v382, roadmap 122; docs/sketches/122-cavern-by-depth.md)

The Cavern is the harder descent (Nuno: it should be a challenge next to the Hollow). It has bands of 10 floors, each ending in a camp or a guardian, and then the Abyss. Every band's mechanic trades speed for greed. It has floor types and marked ladders: plain, busy, locked, cursed chest and lost miner, all offered from floor 2. With no lift, no fifth floor is safe from busy floors. The ladder rock is still a shaft 25% of the time. The bands below the Drifts keep the old one-room floors until their own items.

| Floors | Band | Built | Shape | Mechanic | Creatures |
|---|---|---|---|---|---|
| 1-10 | The Drifts | v382 | dunes, 30 x 20: open sand fields, ridges of rock broken through so nothing is cut off | sinking sand and sinkholes (below) | dust devils, dune scuttlers, cave bats |
| 10 | The Ember Gate (camp, v383) | | hand-built, one screen: the Vent's door, a fire, a gold seam, marked ladders in sight | the fire gives back half your health, once a day (S.sunken.rested; the Hollow's camp: all of it) | none |
| 11-20 | The Buried Streets | v386 | streets, 30 x 20: two-wide lanes in a grid (blocks 5 to 6 tiles), houses (a doorway or two onto a lane), courtyards, rubble; rocks 22% of the open ground | sealed tombs: 2 or 3 a floor, each a chest and an umbrite seam (35% of its floor) behind a slab; its lever in another block's wall on a lane, at least 8 steps away; pulling it opens the slab and names the direction | sand wraiths, tomb shades, bone walkers |
| 20 | The Street of Kings (guardian, v386) | | hand-built, one screen: a hall of pillars | the Tomb King: 900 health, 26 damage, 240 XP, drawn twice as big (the sand wraith's shape, a gold rim); calls 2 sand wraiths at 66% and 33%, faster below 33%; loot umbrite 4-8, gold 6-10, bone shards 4-8 half the time; the first time its hoard: 3 umbrite bars, 4 gold bars, 3 magma geodes, 2 heartstones; beaten once, floor 21 is a start (S.sunken.beaten) | |
| 21-30 | The Umbrite Veins | v387 | veins, 30 x 20: 5 to 7 chambers (ellipses of radius 2.5 to 4.5), joined by one-wide winding seams along a spanning tree; rocks 35% of the open ground (40% of that in seams), a quarter of them umbrite besides the floor's own share | tremors: every 10 to 16 s, 3 to 5 stones within 6 tiles, one on your tile; a ring warns 1.5 s; a stone on you: 12% of max health, thrown clear; every stone becomes a rock (the floor's own ore) | sand bulls, sand spitters, hollow serpents |
| 30 | The Veinheart (camp, v387) | | hand-built, one screen: glowing umbrite, a fire, an umbrite seam, marked ladders | the fire gives back half your health once a day (as the Ember Gate's); no tremors | none |
| 31-40 | The Drowned Necropolis | v388 | islands (the Flooded Galleries' shape), 36 x 24: 6 to 8 tomb islands of radius 3 to 5 (191; were 2 to 3.5) in black water, causeways of planks along a spanning tree; rocks 14% of the land; cave fish in the water | rising water: from 6 s after you arrive, the ground beside the water floods, then one step further every 8 s, up to 6 steps; floodwater slows (0.65 of walking pace); rocks it reaches stand in it; the landing never floods | scorch rex, tomb shades, hollow serpents |
| 40 | The Sunken Throne (guardian, v388) | | hand-built, one screen: a throne room with pools of black water | the Drowned Regent: 1,100 health, 30 damage, speed 28 and 39 below 33% (262; 20 and 30 before), 300 XP, drawn twice as big (the tomb shade's shape); calls 2 tomb shades at 66% and 33%, faster below 33%; loot umbrite 6-10, gold 8-12, magma geodes 1-2 half the time; the first time its hoard: 4 umbrite bars, 5 gold bars, 4 magma geodes, 3 heartstones; beaten once, floor 41 is a start | |
| 41+ | The Abyss | v389 | each floor borrows the Drifts, Streets, Veins or Necropolis (shape, look, mechanic; not its camp or guardian), by floor and day (data/bands.js deepIn) | from floor 41 a second danger the borrowed band lacks: tremors (as the Veins') or 3 to 5 patches of sinking sand of 10 to 24 tiles | the whole Cavern's |

| Sinking sand (data/sunken.js) | Value | Counterpart |
|---|---|---|
| Cover | 5 to 8 patches of 14 to 34 tiles, at most 40% of the open floor; never on the landing | ours |
| Walking on it | 0.6 of walking pace, quick to answer (data/surfaces.js sand); flyers pass over | ours (no Stardew sand) |
| Gives way | after 0.8 s on one tile (v384; was 1.5, longer than mining a rock); opens 1.2 s later | ours |
| Caught in a sinkhole | falls 2 to 4 floors, 10% of max health | Stardew's shafts by role (3 to 15 floors, a fall's damage); our shaft's 10% |
| Sinkhole left open | Use drops you through it on purpose, the same fall | as a shaft |
| A rock on sand | leaves sand when it breaks | |

The Cavern's own floor types (v383; also plain, busy, locked, cursed chest and lost miner, from floor 2):

| Type | From | What it is | Counterpart |
|---|---|---|---|
| shaft | 3 | a marked ladder that is a shaft: 3 to 8 floors down, 10% of max health, onto a plain floor | the Skull Cavern's shafts, chosen in sight |
| hoard | 4 | umbrite rocks 4 times as common and gold twice (v385; at most 80% of the rocks; was both twice); no ladder rock; the toughest creature (twice its health, a crown) opens the way down where it falls, beside a chest (v385) | Stardew's treasure floors |
| sinkhole | 3 (the Drifts only) | no ladder; 4 to 6 open sinkholes out across the sand (more than 8 steps from the landing); drop through one | the band's sinkholes as a whole floor |
| tomb | 12 (the Streets only) | no ladder rock; the ladders stand sealed in the floor's tomb farthest from the landing; pull levers until its slab rolls aside (every tomb keeps its chest) | the band's tombs as a whole floor |
| quake | 22 (the Veins only) | tremors every 3 to 5 s, 4 to 7 stones; the ladders in sight 92% of the way across, the shortest way there clear of rocks, a chest by them | the band's tremors as a race (the Hollow's caving floor, from above) |
| flood | 32 (the Necropolis only) | the water rises every 2.5 s from 3 s, up to 14 steps, and is cold: wading costs 2% of max health a second; the ladders on the highest ground (the open tile farthest from the water), the way there clear, a chest by them | the band's water as a race |
- Watering can: Gold can 85 water, 10,000g and 5 gold bars; Umbrite can 100 water, 25,000g and 5 umbrite bars (Stardew's gold and iridium cans).
- Lodge goals: 100 sand wraiths (Desert veil hat; Stardew 100 mummies), 50 scorch rex (Crested helm; Stardew 50 pepper rex).
- v230 lodge goals for the chargers, one a zone, each counting all its chargers: 150 in the Hollow (burrow beetles, tusk boars, stone rams, gloom hounds) for the savage ring (after each defeat you move faster for 3 s: 2 speed-buff points, +30%; Stardew's savage ring, from its 150 void spirits); 60 in the Sunken Cavern (dune scuttlers, sand bulls) for the horned helm (a hat; Stardew's hard hat from 30 duggies); 60 in the Ember Vent (cinder hounds, magma rams) for the brace ring (the sword's block lasts twice as long, 1.2 s; ours).
- Dune blade: sword, 32 damage (Stardew's obsidian edge, 30 to 45).

### The Ember Vent, the forge and trinkets (v39)

Stardew's volcano dungeon and its dwarf forge, by role. A door on Sunken Cavern floor 10 opens the vent; it has 10 floors (strength 130 + 3n), and floor 10 is a quiet room with the forge. Once reached, the Hollow's entrance offers the vent's floor 1 and the forge.

- Floors: 8% lava (solid), rocks 30% cinder (5 hits, 1 to 3 cinder shards, 50g each like Stardew's), 8% umbrite, 12% gold; 7 to 14 monsters: magma sprite (flies, 35 XP), ember golem (slow, tough, 45 XP), plus scorch rex and serpents; a chest on 15% of floors (trinkets, cinder shards and starstones join the loot from strength 100 and 130).
- Gem forging (Stardew: ruby, aquamarine, jade, emerald, amethyst, topaz): up to 3 gems a weapon; the gem plus 10, 15, then 20 cinder shards.

| Gem | Effect |
|---|---|
| Heartstone | +10% damage |
| Tidestone | +4% critical chance |
| Frost tear | criticals 25% stronger |
| Ember quartz | swings 10% faster |
| Violet stone | +25% knockback |
| Hollow amber | +1 defense while it is the weapon in use |

- Enchanting: 20 cinder shards and a starstone (Stardew: a prismatic shard and 20 cinder shards). The result is random among those that fit and replaces the old one.
  - Weapons: vampiric (+3 health a defeat), crusader (+50% against the undead: bone walkers, sand wraiths, and since v303 Mournfield's dead), bug killer (double against every bug, v346: mites, beetles, scuttlers, shellbacks, wasps, firefly moths), haymaker (30% chance of fiber, cloth or coal a defeat).
  - Tools: efficient (no energy; any tool), powerful (one more hit; pickaxe and axe), bottomless (watering can), calm (wider fishing zone; rod).
- Trinkets (Stardew 1.6's fairy box, parrot egg, ice rod, frog egg), one worn, fixed strength, sell 1,000g: lantern moth (1 health every 3 s underground), magpie charm (2 to 12g a defeat), frost rod (freezes the nearest monster 2 s, every 6 s), toad charm (eats a monster with 25 health or less within 3 tiles, every 10 s). From chests at strength 100 and up; the magpie charm also for 150 magma sprites.
- Pickaxe at Bram's (Stardew's pickaxe upgrades, 5 bars each): copper 2,000g (2 hits a swing), steel 5,000g (3), gold 10,000g (4), umbrite 25,000g (6).

#### The Vent and the Peak by band (v390, roadmap 123; docs/sketches/123-vent-and-peak.md)

The two climbs played one role with the same creatures; each now has its own identity and six of the twelve kinds (data/monsters.js zones vent and peak; lodge goals count as before). Each has two bands of four floors, a camp on the 5th (123b, 123c) and its top room on the 10th, and floor types: plain, busy, locked, cursed chest and lost miner, from floor 2. The Vent is a cave; the Peak is open air (v394, roadmap 124a): every floor, the Lookout and the summit take the hour's light as the island does, with no cave ring round you (no weather there yet).

| Climb | Floors | Band | Built | Shape | Mechanic | Creatures |
|---|---|---|---|---|---|---|
| Ember Vent | 1-4 | The Slag Galleries | v390 | slag, 30 x 20: 3 to 5 lava lakes of 30 to 70 tiles (at most 40% of the floor); ground they cut off is joined back on dry ground, but for the 2 biggest pieces of 6 tiles or more, islands with ore (45% of their ground; the ladder never there) | quenching: the watering can on lava cools it to slag (walkable) for the visit, 1 water and 2 energy a tile | ember slimes, magma sprites, lava lurkers |
| Ember Vent | 5 | The Bellows Rest (camp, v391) | | hand-built, one screen: a fire, a pool, a cinder seam, marked ladders | the fire gives back half your health once a day (S.climbs.vent.rested); the pool refills the watering can | none |
| Ember Vent | 6-9 | The Bellows | v391 | halls (the Frost Halls' shape, no ice), 36 x 24: 7 to 10 halls 3 to 4 wide (191; were 2 to 3), 1 to 3 side rooms; rocks 38% of their open ground | vents: 3 to 5 lines of 2 to 5 grates across narrow parts of the halls (never over the ladder's rock), each on its own beat of 2.6 to 3.6 s: a 0.8 s glow, a 0.6 s blast (12% of max health, thrown clear), then rest | ember golems, magma rams, cinder hounds |
| Smoke Peak | 1-4 | The Ash Slopes | v392 | slopes, 30 x 20: terraces 3 to 4 tall stepping down from the landing, each above a ledge with 1 or 2 two-wide ramps switching sides; outcrops; rocks 55% of the open ground (none in the ramps) | ledges: step on one and drop back a floor (5% of max health; off floor 1, out of the Peak); gusts every 8 to 12 s: ash streams 1.5 s the way it will blow, then 2 s of wind pushing everyone at 0.6 of walking pace, down 3 times in 5, else left or right | stormwings, ash swarms, scorch rex |
| Smoke Peak | 5 | The Lookout (camp, v392) | | hand-built, one screen, open to the sky | the fire gives back half your health once a day (S.climbs.peak.rested); no wind | none |
| Smoke Peak | 6-9 | The Smoke Crown | v393 | dunes (the Drifts' shape, no sand), 30 x 20: 4 to 6 ridges of broken rock; rocks 45% of their open ground | smoke: 3 to 5 fumaroles (solid, more than 8 steps from the landing, never cutting a way off); 3 to 5 banks 2.5 to 4 tiles across rise from them and drift with a wind drawn each floor (9 px a second); one that leaves the floor rises again from a fumarole; inside a bank you see 34 px round you (a grey veil), the ladders' signs glow through | crag spitters, crag shells, hollow serpents |

The Vent's own floor types (v391; the shared ones too):

| Type | From | What it is |
|---|---|---|
| quench (a slag lake; the Slag Galleries only) | 2 | a chest on one tile of ground deep in a lava lake (lava all round), reached by quenching; the ladder under a rock as ever, so an empty can only costs the chest |
| bellows (a roaring floor; the Bellows only) | 6 | the ladders 95% of the way across, the way clear, a chest by them; vents on a 1.8 to 2.4 s beat, as many lines as the halls hold (6 to 8 wanted) |
| gale (the Ash Slopes only, the Peak) | 2 | the ladders 95% of the way across, the way clear, a chest by them; gusts every 3 to 5 s, 3 s long, at 0.7 of walking pace, always blowing from the ladders' side toward the landing |
| smoke (a smoke-lost floor; the Smoke Crown only, the Peak, v393) | 6 | the ladders far across, the way clear, a chest by them; 7 to 9 banks 4 to 6 tiles across |

### Books and mastery (v40)

Stardew 1.6 by role, original titles. Books are bag items you read; the bookseller (item 29) will sell them later.

| Book | Effect | Stardew |
|---|---|---|
| Six skill books (Grower's Almanac, Notes from the Wood, Line and Lure, Rock and Seam Monthly, Herder's Handbook, Wardens' Quarterly) | 50 XP in the skill | skill books, 250 XP (our level curve is about a fifth of Stardew's) |
| The Starlit Primer | 50 XP in every skill | Book of Stars |
| Tailwind Treatise | walk 5% faster | Way of the Wind |
| Blaster's Handbook | your bombs hurt you 75% less | Dwarvish Safety Manual |
| Woodsman's Secret | 10% of chops give twice the wood | Woody's Secret |
| Bestiary of the Hollow | rare monster drops twice as often | Monster Compendium |
| Kitchen of the Air | learn every cooking-show recipe | Queen of Sauce Cookbook |

- Finds: 0.3% per gather of that skill's book; chests from strength 20 hold the primer or a power book. A power book already read can only be sold (500g); skill books sell for 100g, the primer 200g.
- Mastery (Stardew: all skills at 10, then 10,000 to 100,000 mastery XP): all six skills at 10 (food buffs do not count); mastery XP at 6,000, 15,000, 27,000, 42,000, 60,000 and 81,000 (362: Stardew's at 0.6, as the levels are, plus a sixth level for our sixth skill).
- The shrine (Stardew's mastery cave): a stone door in the Wilds west of the Hollow, sealed until mastery opens. A pedestal's sign lights in its skill's colour once claimed (304). Each mastery level claims one skill's perk at its pedestal:

| Skill | Perk |
|---|---|
| Farming | harvests give one more crop 10% of the time |
| Foraging | chopping gives one more wood |
| Fishing | a wider green zone when reeling |
| Mining | one more ore from each ore rock |
| Combat | weapons hit 15% harder |
| Ranching | animal products one quality higher |

## Known issues and open questions

- 264: the same duels with the fights' stages (`--n 14`; 278 of 280 won). Seconds a win takes / health lost. The stages change the pattern, never the blow's strength; where a figure moved from 263's it is mostly the longer volleys at the end. Three rooms were then reworked, because using them did not pay (their rows are 20 to 48 duels each way, with a farmer who walks round the boss): the Mossmother's current runs five rows wide, not three; the Prism Golem's opening is 8 s, two of them the walk back; the Gravewarden's seal is wider and its chains hold the dead it raised. All three reel before they strike again.

  | Guardian | How its attack grows (stage 2; stage 3) | Working the room | Ignoring it |
  |---|---|---|---|
  | The Rootgnawer | two bursts; three, and the roof falls | 54 / 143 | 71 / 189 |
  | The Mossmother | two leaps; three, and wider slicks | 73 / 61 | 118 / 95 |
  | The Rimehorn | more ice; two stamps | 64 / 84 | 84 / 262 |
  | The Bone Abbot | five lines; a second fan between them | 51 / 72 | 115 / 97 |
  | The Ember Wyrm | two lines; three, burning longer | 45 / 194 | 76 / 336 |
  | The Prism Golem | two beams; three, each quicker | 68 / 132 | 77 / 262 |
  | The Tomb King | two judgements; three | 80 / 130 | 93 / 107 |
  | The Drowned Regent | a faster wall; a second from the other side | 83 / 196 | 125 / 332 |
  | The Thornback | two rings; three, and more briar | 70 / 252 | 101 / 406 |
  | The Gravewarden | four graves; one on each side of you too | 54 / 77 | 77 / 110 |

- 359: the Rimehorn's pillars stand staggered at (6, 13), (11, 7), (17, 13) and (22, 7), and its opening is 5 s (was 5.5: a pillar is now always near, and it fell too easily). The Prism Golem's five crystals stand in an arch round it at (5, 9), (8, 6), (12, 5), (16, 6) and (19, 9), and its opening is 7.5 s (was 8: one is always near). A slanting line of four was tried first and read as two stray pairs. By duel (16 fights each way before, 14 after for the Rimehorn, 31 for the Prism Golem, all won), seconds a win takes / health lost: Rimehorn, working the room 56 / 82, now 67 / 60; ignoring it 68 / 207, now 70 / 224. Prism Golem, working the room 54 / 120, now 53 / 87; ignoring it 63 / 258, now 69 / 283. No Stardew counterpart: held near what the fights were.
- 358: the Gravewarden's two winches, 9 tiles apart with the seal between. The first drags it half of the way to the seal and holds for 8 s (crossing takes 2.3); the second drags it onto the seal and opens it for 6 s, as before. By duel (`node tools/lair_duel.mjs --kinds gravewarden`, 24 fights each way before, 30 now, all won), seconds a win takes / health lost: working the room 42 / 84, now 46 / 74, thrown open 3 times as before; ignoring it 73 / 161, now 73 / 143. No Stardew counterpart: held near what the fight was.
- 357: the Drowned Regent's one bell, at the end of the hall the first wall of each tide comes from; it answers only once the wall is rolling, or with the Regent close by. No other number changed. By duel (`node tools/lair_duel.mjs --kinds drownedregent`, 20 fights each way before, 30 now, all won), seconds a win takes / health lost: working the room 74 / 196, now 80 / 206, thrown open 4 times as before; ignoring it 118 / 373, now 117 / 333. No Stardew counterpart: held near what the fight was.
- 356: the Bone Abbot's candles in a row: five, 4 tiles apart, light 36 px (was 38). A lit one waits for the Abbot, breaks its ward once and burns 20 s more; all go out as a stage begins. Open 5.5 s (was 4.5). By duel (`node tools/lair_duel.mjs --kinds boneabbot`, 36 fights each way before, 30 now, all won), seconds a win takes / health lost: working the room 44 / 71, now 49 / 80, thrown open 6 times as before; ignoring it 101 / 138, now 99 / 140. Three candles took 87 s, so there are five. No Stardew counterpart: held near what the fight was.
- 355: the Rootgnawer's roots come and go: two as you come in, one more 2.5 to 4 tiles from where it comes up to stay, three at most, a cut one gone. By duel (`node tools/lair_duel.mjs --kinds rootgnawer`, 36 fights each way before, 40 now, all won), seconds a win takes / health lost: working the room 45 / 124, now 46 / 131, thrown open 3 times where it was 4; ignoring it 62 / 196, now 62 / 190. No blow left a farmer without a way out. No Stardew counterpart: held to what the fight was.
- 323: room for the three that charge. The Rootgnawer's and the Rimehorn's rooms are 28 x 19 (were 24 x 16) with their roots and pillars 13 tiles by 6 or 7 apart; the Thornback's clearing keeps its size and its nests stand at the edge. By duel (`node tools/lair_duel.mjs --room`, 14 to 16 fights each way, all won), working the room, before and now: the mean rush Rimehorn 22 px, now 70; Rootgnawer 77, now 87; Thornback 73, now 82. Rushes that met a pillar, Rimehorn: 95%, now 76%. Seconds a win takes / health lost: Rimehorn 53 / 28, now 56 / 78; Rootgnawer 37 / 110, now 45 / 130; Thornback 64 / 210, now 52 / 172. Ignoring the room, all three are within 5 s and 20 health of before. The other seven keep their rooms: none of their blows ever left a farmer without a way out in time. Every guardian but the Gravewarden (whose crypt goes on past its chamber) now notices a farmer anywhere in its room (`notice`, 200 or 220 px before).
- 319: room to rush. Of all the full-length rushes that can start in the room, the share nothing solid cuts short: Rootgnawer 27% before, 47% now; Thornback 16% before, 29% now; the Rimehorn is meant to be baited into its pillars and stays as it was. By duel (`node tools/lair_duel.mjs`, 14 to 20 fights each way, all won), seconds a win takes / health lost, before and now. Rootgnawer: working the room 38 / 123, now 40 / 114; ignoring it 61 / 200, now 64 / 191. Thornback: working it 60 / 242, now 59 / 268; ignoring it 73 / 292, now 77 / 297. Their pieces stand further out, so they hold a boss open 5.5 s (was 4.5).
- 320: how long a boss goes quiet. Thrown open, a boss used to wait out the rest of its clock afterwards, so the better you worked the room the longer it did nothing. By duel (`node tools/lair_duel.mjs`), the usual wait after an opening, before and now: Prism Golem 9.8 s, now 4.3; Gravewarden 7.9, now 4.7; Mossmother 6.7, now 4.5. Between attacks, where the room is ignored: Prism Golem 8.6 s, now 6.1; Tomb King 7.9, now 5.4; Bone Abbot 6.9, now 5.4; Gravewarden 6.5, now 4.0; Drowned Regent 6.7, now 4.7. Never over CALM (7 s) at any stage (tests/lairs.test.mjs). The spears of a Tomb King's plate reach 38 px (was 30, short of him as he followed you over it): working his room takes 53 s and costs 100 health (was 70 and 160), ignoring it 84 and 111 (was 84 and 112). The others cost about what they did, except that ignoring the Gravewarden's chains costs more (137, was 102) and the Prism Golem's crystals now save health (129, was 250). All fights won, 12 to 24 each way.
- 270: blows land on a guardian as far from its middle as holds three quarters of what is drawn of it on that side, front and back apart (15 to 31 px; the Rootgnawer 30 before it, 25 behind), `boss.body` `[front, back]` overrules it. By duel (10 fights each way, all ten guardians, before and after) every fight is won and a win takes from 9% less to 6% more time.
- 266: the guardians in their own art. They are drawn 56 to 94 px wide (they were about 48), so your blows landed 10 to 19 px either side of a guardian's middle, measured from its art (267; wider since 270); its touch is still 11 px. By duel (6 fights each way, before and after) a win takes about 8% less time, and none is lost that was won. Aurel's statues keep their old, plainer figures.
- 296: a guardian hurts to touch as far as its body is drawn (11 to 35 px to a side, from its art; before, 11 for all). By duel (`node tools/lair_duel.mjs`, 10 fights each way), health lost before / after by a farmer who keeps clear of the body, all still won 10 of 10. Working the room: Rootgnawer 94 / 123, Thornback 231 / 246, Mossmother 57 / 74, Gravewarden 71 / 71, Rimehorn 67 / 26, Bone Abbot 70 / 75, Ember Wyrm 195 / 192, Prism Golem 149 / 240, Tomb King 117 / 150, Drowned Regent 173 / 185. A farmer who stands in the body and never uses the room now wins 1 of 10 against the Mossmother, 2 against the Thornback and 4 against the Bone Abbot; the other seven, and all ten with the room worked, 10 of 10. Stardew's monsters too hurt wherever their body touches you.
- 263: the guardians by duel (`node tools/lair_duel.mjs --n 14`; a farmer dressed for the depth, on Normal, who misses one mark in four). Seconds a win takes / health lost, dishes eaten on the way. Working the room is the quicker way in all ten; for the Mossmother (twice as much), the Gravewarden and the Tomb King it costs more health, for the walk to the piece. The Gravewarden asks far more than it did, when it hardly touched you.

  | Guardian | Its attack | What throws it open | Working the room | Ignoring it | Before 263 |
  |---|---|---|---|---|---|
  | The Rootgnawer | digs, bursts up under you | hanging root (stones) | 43 / 115 | 69 / 217 | 55 / 180 |
  | The Mossmother | leaps, leaves a slick | sluice wheel | 82 / 107 | 114 / 49 | 78 / 66 |
  | The Rimehorn | falling ice | its rush into an icicle pillar | 52 / 60 | 86 / 273 | 84 / 261 |
  | The Bone Abbot | three lines of bone; its dead rise once more | vigil candle's light | 55 / 92 | 110 / 89 | 80 / 100 |
  | The Ember Wyrm | a line of fire that burns on | cistern (longer as it draws breath) | 44 / 156 | 72 / 321 | 54 / 266 |
  | The Prism Golem | a beam that follows you | clear crystal between you | 85 / 216 | 89 / 357 | 67 / 414 |
  | The Tomb King | spears along your row and column | spear plate | 75 / 122 | 86 / 106 | 72 / 131 |
  | The Drowned Regent | a wall of water with one gap | drowned bell while it is up | 81 / 220 | 117 / 443 | 87 / 273 |
  | The Thornback | a ring of thorns; briar behind its rushes | wasp nest | 70 / 277 | 94 / 376 | 75 / 337 |
  | The Gravewarden | three graves in a row | chain winch, while it is on the seal | 57 / 101 | 76 / 88 | 51 / 9 |

- 205: the town's daily find is worth about 25g in coins and goods a day, small change beside the farm; the balance bot takes it on days it shops (the report moved a few percent either way, mostly the dice falling differently).
- 239: the Duskmarch measured (`tools/delve.mjs --zone duskmarch`; 20 visits of the fast player by gear, share that finish). Early is floor 40's cutlass, mid floor 70's greatsword, late the Cavern's dune blade. The simulated player neither dodges a rush nor turns back, so read these as low, and against each other.

  | Place | Early | Mid | Late | Where the rest end |
  |---|---|---|---|---|
  | Gloamwood's stone | 19 | 20 | | its five dead |
  | the Tangle, end to end | 20 | 20 | | |
  | the north tomb | 12 | 20 | | spread over its rooms |
  | the Founders' Court | 16 | 20 | 20 | the guard |
  | the Briarwild | 0 | 20 | 20 | all three roots are cut every time; the Thornback ends the visit |
  | the chapel catacombs | 0 | 1 | 19 | the choir's waves, then the Gravewarden |

  So: the lamps' 30 s is enough (1.1 rounds on average), and the Fen costs a fall or two, not the visit. The Thornback is a wall for a player whose gear suits the rest of the way there; its numbers stay as they are. The catacombs wanted a better weapon than the one they gave, so 240 made the gravewarden blade hit the dead twice as hard: 42, beside the dune blade's 32, and still 21 against everything else.
- 199: opening a farm in a second tab closes it in the first. Anything played in the first since its last save (the save runs when a tab is hidden, and each night) is lost only if both tabs are on screen side by side.
- 183f: The horse has side views only, so riding up or down the screen shows it side on, facing the last way you went across. A front and back view needs new horse art.
- 183f: Seated facing you or away, a person's lowest rows are their shirt (as body.png draws them), so a light shirt shows a pale band at the lap.
- 183f: The village bench facing down (the one by the vegetable beds) is not drawn under whoever sits on it; seen on the old sheet too.
- 175, 177: Nothing casts a shadow from a direction: people, animals, trees and buildings keep the shadow drawn into their art, as in most games seen from above. Walls in caves and rooms hold light back softly (a pillar leaves a dim patch, light creeps a little round a corner); outdoors, lamps and windows light through buildings and trees. A light set into a wall spreads from the open tile in front of it, and a light walled in on every side lights as in the open. Your own light in a cave is worked out from the middle of the tile you stand in, so the patch behind a pillar moves a tile at a time as you walk (soft enough not to show).
- Art files: every placed decoration and machine (placed.png), the ground cover (cover.png), burrowers' mounds (mounds.png), the small things by the ways (wayside.png), what gives light and its flames (lights.png) and every prop (props.png, scenery.png, pieces.png, dusk.png, variants.png; the ranch pen's fence from ranch-fence.png) has a sheet frame, kept so by tests/asset-coverage.test.mjs; the code art is only the fallback while sheets load. Item icons are code shapes by design, apart from crops and forage. Cave water, floodwater, ice, cooled slag, crumbling floor, bone walls and ledges repeat four variants, picked by place.
- 161: Mine bands differ by ground pattern, rocks, litter, hangings, motes, light and sound, and (162) each builds its walls its own way; the Deep and the Abyss take the look of the band they borrow. The landmark rooms get their band's litter too. The new ambient sounds are generated placeholders like the rest (assets/audio/placeholders.json).
- 146: A temperament follows the animal's name, so two animals of a kind with the same name (renamed) share one.

- 145: Orders finished before this version leave no mark (the save never kept which ones were done); done again, they do. The dish of the day can be a dish an order has put on the menu, so it shows twice.

- 144: After the sun shrine scene Hale and Aldous still tease each other in their friend lines (data/topics.js ABOUT), as friends who argue do; nothing in their talk changes with the reveal yet.

- 143: Festival top prizes are counted from this version on, so an older farm's past wins do not count toward Champion. Milestones an older farm had already reached are remembered from its first morning but never were news. The statues are drawn in code only (no sheet frame yet in placed.png).

- 137a: Only the spouse, the roommate and the dinner guests comment on the rooms; other neighbours never come in, so they only hear news of renovations and finished sets. Moving furniture around or taking it out gives no remark; selling a set's piece does not undo the news.

- v331: The balance bot buys furniture once it has 50,000g beyond its next goal but does not place it (the farmhouse is not in the simulation).
- v322: Over the field, the hotbar covers the field's bottom row and the clock its top right corner (they turn see-through while you are under them, but stay in the way of a click there). The polish sweep seeds a save before its dialog and panel stops, so those are photographed beside the field; its map stops (no farm) show the layout over it.
- v321: A farm cannot move to Wide acres (Nuno: new farms only, for now). The balance bot plays it with the open field's plan (its field and machines in the homestead corner, buildings from the far corner): energy limits it before land does, so its gold is close to the open field's.
- v319: A farm in its second week when a tip generation ships counts that generation as seen (it is past its first week). A save with a farmer profile left empty past day 1 (only test saves made by the balance bot) opens the new game screen on load.

- v303: The balance bot never goes to the Duskmarch (137d gave its creatures a Guild goal; the bot claims no goals, which pay no gold) (its loot and weed fiber are not in the report). Mournfield's dead rise at the same night light as everywhere else.

- v130: The second farmer's tool level and enchantments are yours (v332: their skills and professions are their own; v333: their pickups fly to them). Food buffs are shared. Neighbours' talk about what you did yesterday counts their level-ups as yours.
- v144: With both dialogs open, the keyboard's focus follows whichever box was used last: a controller takes it back on its first press, and the keyboard player can click or Tab back into theirs.
- v129: The second farmer is not saved (their energy is, v130). They walk through neighbours and animals as you do, and stay in the house while you are in bed.
- v128: The reckoning is a dialog, not a walked scene; Bram is not by the bin while it shows. The two-year balance run in CI ends the day before it, so its gleamfruit never shows in the report.
- v127: A farm cannot be deleted from its slot (New farm starts over in the slot in play). Key, sound and display settings are shared by all three farms.
- v126: Controller buttons cannot be rebound, and there is no rumble. 137h: the arcade cabinets play with a controller too (the stick moves, A throws or jumps, B goes back), and everything dragging does in the Bag has a button the controller reaches (pick the item, then Pin, Put in the chest or an item slot key); only dragging itself needs a mouse or touch (fishing works: A casts and, held, lifts the bar). Button names are Xbox-style. Only the first controller is read.
- v125: Motion speed does not reach water ripples, seasonal petals and leaves, or blinking. Changing it shifts the wind's wave once.
- v124: Only neighbours react to the rain itself (137e moved the animals in and the pet to the porch, but neither sighs or shakes off). The rain sigh does not happen indoors or in mist.
- v123: Only the watering can perks crops up (sprinklers and rain water them without it). Hats and the horse do not stir in the wind. Water and foliage already moved (v102, v103).
- v122: A first-week goal left undone stays until it is done (v241 made the arrival a walked cutscene with Bram; 136b made the goals pay).
- v237: On itch.io there are no debug tools (no Debug tools button in the menu, the ` key does nothing). Everywhere else they stay, for testing.
- v363: Cheat mode, for testing: typing `nunomenezes` in play (or the debug tools' button) stops the clock, makes one pickaxe hit break any mine rock (v377: the first on a floor opens the way down there, the Hollow's two marked ladders; it used to go a floor down), and keeps every resource topped up so no cost or requirement blocks you. Not saved; not on itch.io.
- v233: On itch.io the farm is kept in the browser storage of itch's player only (shared by every itch game, and cleared with itch's site data); it does not carry over from or to the GitHub Pages copy. A one-time notice says so and offers Export save. Offline play (the service worker) is off there.
- v121: Offline needs one visit online first. Since 192 the kept copy is used first, so a slow connection no longer delays later visits; a new version shows from the start after the one that fetched it, or at once from the title's update button. Since v233 the font ships with the game, so it shows offline too. Sounds never played online are missing offline (the generated ones play instead).
- v120: Contrast changes the HUD and messages, not the field's own art (soil, crops and paths keep their colours). On a phone the page could already scroll sideways by a few pixels before v120; Text size does not change that.
- v119: Keys are named by their place on a US keyboard (the browser's key codes), so on another layout a key can be named differently from what is printed on it, though it works as bound. The arcade cabinets keep their own keys. A long key name (R Shift) is cut short in a hotbar corner.
- 195: Everything but an exported file is in the browser's storage: clearing site data, or a browser that clears sites left unplayed (Safari does), takes the farm and its copies together. Asking the browser to keep them (navigator.storage.persist) is a request it may refuse, and Safari's rule for unplayed sites may not honour it.
- v118: One farm per browser (save slots are item 61). Reloading the page saves first (the tab hides), so a farm put into storage by hand is overwritten unless the page is closed.
- v114: Markers and pins are per place, not per tile: the map is a grid of places, not a drawn map, and has no paths between them. Quest markers point at where you hand in (the village board, the Lantern), not where the item is found. A save from before v114 counts every place it could reach as found (the dunes once the old wing is whole, the island once the boat is mended, the dig site once its bridge is fixed), and the story steps it had already passed as done "before this journal"; the finished-quest log starts empty, with totals. The balance bot does not open the journal (nothing in it earns or spends).
- v113: The bag has no limit by design (Nuno dropped backpack slots, October 2026), so there is no splitting, merging or full-bag warning. No controller support (item 52c). Search matches names only. Icons are drawn per kind, not per item: two forage items of a similar colour look alike. The chest holds kinds, not slots, as before. The balance bot does not open the Bag (nothing in it earns or spends).
- v111: The outdoor scenes are set when a game loads and only on open grass or sand, like signs; the balance bot does not load them, so its maps are unchanged. Neighbours do not visit or move them.
- v110: The stone's blessing is random, not chosen, and does not stack with itself (one a day). A buff blessing ends at bed like food. The balance bot touches the stone every morning (6 game minutes); the daily roll shifts its random draws, so its run differs (about +9% gold at the end) with no change in prices. The Lantern Float is not in the bot (137c: its reward is friendship and a decoration, no gold). Neighbours walk to the beach from wherever their day leaves them; the Lamplighter stays below.
- v109: Footsteps are the player's only; neighbours and animals walk silently. Indoor floors all sound like wood, rugs included.
- v108: The cart line has three stops; the farm has none (its ground is the player's). The balance bot does not ride carts; it rarely restores the boiler room. Ashgrove's grey paint shows from joining, before any room is bought.
- v107: Signs are set when a game loads and only on open grass or sand; a sign whose tile is not open is skipped. The balance bot does not load them, so its maps are unchanged.
- v106: Neighbours do not use the ridge path (the mountain is not on their routes). Chopping progress on the trunk is forgotten overnight, like a half-chopped stump's. In the balance simulator the trunk takes one open grass tile from the mountain's forage spots, which shifts its random draws (about +3% gold at the end with no change in play); the bot never cuts it.
- v105: Lamp posts are drawn only: you and the neighbours walk through them. Windows follow the clock, not who is home: a cottage stays lit while its neighbour is at the tavern. The light is looks only (night is no safer or easier near a lamp).
- v104: Leaves and petals fall from the map's own tree tiles and the farm's grown alders and old trees (304), not from fruit trees, so a map with few trees (the beach) sees few. They rest on whatever is below, water and roofs included, and do not pile up or need sweeping.
- v103: Clotheslines are drawn only: you walk through their posts, and so do neighbours. The farm's line hides when anything is placed, planted or growing on a post tile, and on layouts where those tiles are not grass. Wind does not move the player's clothes, hair or buildings, and fruit and leaves do not fall. Reflections in water do not lean.
- v102: Reflections mirror characters, animals and planted trees only: the cached map art (tree tiles, buildings, the pier) is not mirrored. The sheet's own still ripples stay under the moving ones. There is no reduced-motion setting yet.

- v101: Hints read the farm as it is, not what you have done before, so a hint can repeat until its condition changes (the morning tip shows at most one, and Tips in the menu turns it and the tool tips off). The tool tip only fires on presses that give no feedback at all; tools that already answer (the can on grass, the pan off its spot) keep their own messages. The balance bot crafts one at a time; batch crafting changes no prices.

- v99: Undo covers only kit objects (`G.S.placed`): not fertilizer, crab pots, tilling, planting or buildings. It is forgotten overnight and on load. Fruit trees still cannot be picked up (Stardew's cannot either). The new side and back views of seats are drawn in code; the furniture sheet holds the front views only. Turning is looks only: neighbours and the player do not sit.

- v100: The farmhouse windows sit at fixed spots on the north wall (two, a third with the reading nook, one in the kitchen); placed furniture can stand under them. Indoor light is looks only: a dark room does not slow anything. The ambience volume is a per-browser setting like Sound and Music, not part of the save.
- v72: Wildlife is drawn only: you cannot catch or befriend it, and it is not in the balance bot. The new light is darker than before from 8 pm (half dark at 10 pm, was about a third). (v100: the ambient sound has its own volume slider.)
- v71: The bag still has no item limit, so chests organise and protect items rather than add room (Nuno's choice; a bag limit would be its own roadmap item). The balance bot ignores chests, signs and the computer (no gold). Signs show their text only when you face them. The world map is a grid of places without the connecting paths.
- v70: The balance bot ignores the picture house (it skips friendship) and the cabinets (no gold). Neighbours go to the films whatever their schedule says.
- v69: Odile and Quill are names on their counters (Tamsin is a neighbour since v166, Aldous since v175), not villagers with schedules or gifts. The balance bot opens mystery boxes and spends prize tickets but does not shop at the cart, the bookseller or the ranch counter (same prices as the coop and barn).
- v68: the balance bot does not dig artifact spots or donate: artifacts are a small side income (about 40g a spot) and rewards are kit items. The excavator profession still only doubles gem and egg finds, not artifacts.

### Simulated balance (advisory)

Balance warnings from tools/balance.mjs are information only since v11: values follow the Stardew scale instead of being tuned to the checks. Latest run (strategy full, 2 years, 5 runs, v12): about 989,000g at the end (+40% from the greenhouse); crops are 55% of income; the greenhouse is bought around Summer 16 of year 1.

- v65: the balance bot does not repair the boat or farm the island yet; island crops are not watered by rain (only the farm's soil is).
- v64: the coach needs the whole old wing restored (or bought from Ashgrove), which the balance bot rarely manages, so it never visits the dunes, nor (276) their forage, digs, caches or vault, so their gold is in no report (the vault once, about 5,100g; a cache, a few hundred a week); it also never buys the Oasis's seeds in town. Adding a crop shifts the simulator's random draws (mixed seeds), so its report moves by about 1% with no change in play.
- v63 (simulator only): the farm has room for the full field and every building (about 175 free tiles outdoors, and the shed holds machines inside); the bot was the one running out, by putting every machine outdoors and by giving up on a building when clearing debris for one spot freed another. It now buys the shed after the greenhouse and puts its machines inside, and buildings skipped for lack of room fell from about 3 a run to 0.4.
- v62: in the simulator the bot takes Sable's challenges when its bag holds a third of one and spends its moonstones on heirloom boosters, but by the second year its field already holds rich boosters (they stay in the soil), so the moonstones buy it nothing: the challenges cost it about 3% of its gold (crops handed in instead of sold). That is the trade a player makes for the shop's rare items.
- v61: orders pay gold and a heart rather than Stardew's mix of gold, recipes and items; the friendship is our choice. Fixed in v61: since v49 a request from one of the twelve later villagers (no note text) crashed the quest board; they all have notes now, with a fallback line for any new villager. In the simulator the bot takes an order when its bag already holds a third of it, keeps those items back from shipping and hands them in at the board.
- v60: the old wing's rooms give items and gold; restoring them all only sets `G.S.restore.done`, which item 27 (the desert bus and the island boat) will use. Stardew's room unlocks (greenhouse, quarry bridge, minecarts) already exist here from the start or for gold, so Nuno chose new rewards over moving them. v238: Nuno moved one, the quarry bridge now opens with the workroom; the balance bot uses the quarry only once its bridge is mended. Roadmap 83b: the bot buys the wood and stone a bundle still needs from Bram when gold is spare, so it finishes the workroom (the winter forage bundle sets the date: day 87 or 88 of year one) and reaches the quarry in every run. In the simulator the bot keeps bundle items back from shipping, plants one tile of each crop a bundle needs, gives on a walk to the hall and pays the vault from spare gold; it never fishes the sea or lake or digs cinder shards, so it rarely finishes the fish tank or the boiler room. Reward machines it places take farm space, so more buildings are skipped for lack of room.
- Sprinklers make watering free once you have the ore. That is intended, but it removes a daily energy cost; watch whether energy still matters by mid-summer.
- Hotbar changed in v8: crops moved from keys 6 to 9 into one seed slot on key 6. Old saves keep the crop they had selected. v9 adds slot 7 (kit) at the end, so no key moved.
- Winter crops only grow in the greenhouse; outdoors winter has 2 forage items, 5 pond fish and 2 ice-hole fish.
- Four neighbours with scenes at 4 and 8 hearts only. Quest friendship can pass 3 hearts; the reward then arrives on the next talk or gift.
- The week has no names; rest days are only visible by where neighbours are.
- Two placed objects can wall the player in; picking one up from the inside fixes it, but nothing prevents it.
- Neighbours do not block the player, and a neighbour walled in by placed objects walks straight to their next spot. (Fixed in v76: they used to walk straight through trees and buildings.)
- Chickens never leave the yard.
- Existing recipes still use stone and ore where Stardew uses wood (the v11 substitution). Switching them to wood now that wood exists is Nuno's call; it would raise costs on saves that have no wood yet.
- Hardwood only comes from the large stumps a farm starts with (2 each). More sources arrive with new areas (roadmap item 21).
- Debris can creep onto grass the player meant to keep free; paths keep it off.
- Farm water uses the pond's fish; sea and river fish of their own come with the fishing overhaul (roadmap item 20). It freezes in winter like the pond.
- The balance bot farms the same field on every layout, so `--layout` runs show what the layout costs or adds to that field, not a tuned strategy for it.
- Pet friendship never drops; Stardew's pets also forgive neglect. The horse has a fixed name.
- Weather does not change fishing or neighbours yet (Stardew has rain-only fish and neighbours who stay in). Rain sound and richer effects come with the atmosphere item.
- Fruit trees cannot be moved or removed, even with the axe. Plant them where they can stay.
- Giant crops need a 3x3 block with no sprinkler inside, so a field laid out in sprinkler rings never makes one. The balance bot farms that way, so the simulator never sees a giant crop.
- The worm bin and bait maker are not built; bait is crafted from gel (v41). The balance bot's catch rate comes from playing the real catch bar with a quarter-second reaction (tools/balance.mjs REACT); real players may do better or worse.
- v54 to v58: two festivals every season now, three in spring. Nuno chose the dance (v58) and the grange fair (v59, gold prizes rather than a token currency) from the rest of the themes; ice fishing, night market, fishing derby, squid contest and desert festival are not planned. The dance is a dialog; the dancers are not animated. The 5x gift multiplier at the Longnight Feast is our reading of Stardew's; check it against yours. Maze night keeps its own hours (22:00 to 23:50); the shops still shut that whole day. Shops shut on festival days, so now on Spring 13 too. The balance bot does not play the egg hunt; at the grange fair it shows one of each kind first, from what is left in its bag after shipping, so it rarely places high. The 2 points lost per empty grange slot is our reading of Stardew's rule.
- v53: children do not grow past toddler; there is no child bed, and a third farmhouse room is not needed.
- v52: the chore chance (40%) is ours: Stardew's odds vary by chore and friendship. No wedding ceremony scene, just a message; no spouse room. The beach does not show rain, so check the weather in the top bar for the boatman.
- v51: no group 10-heart event when dating several (Stardew has one); jealousy is a flat 20 points per gift to another partner, not tied to who sees it.
- v50: all twelve newer villagers (v49 and v50) have no heart scenes, 3-heart rewards or mail letters yet, and never visit the farm. Villagers walk through houses between waypoints (they ignore walls, as before).
- v49: the six new villagers have no heart scenes, 3-heart rewards or mail letters yet, and they never visit the farm.
- v48: gifts stay one a day per neighbour; Stardew allows two a week plus the birthday. The four existing neighbours only: new villagers, homes and outfits come in items 23b and 23c.
- v47: the clinic has no muscle remedy (Stardew's cures exhaustion, which we do not have). The phone does not report tool upgrades (ours are instant) or sell animals.
- v46: shops have no interiors yet; the keepers stand by their doors while open. Tool upgrades are still instant (Stardew's take two days). Animals are still bought at the coop and barn.
- v46: the balance bot shops on open days only, pays one walk to town a day and stocks seeds in the morning (double before Wednesday); over 15 runs earnings are flat to +4% a season and gold at the end of year 1 about 3% lower as it buys more buildings and animals sooner.
- v45: the balance bot cuts the grove log once it has the copper axe, forages the grove and the railway once open and chops the grove stumps with spare energy; over 15 runs forage income rises about 16% and fish income falls about 15% (less time at the pond), gold at the end of year 1 about 4% lower. It does not soak, visit the sewer or buy from the trader.
- v45: the railway's tracks draw as a plain path, and the sewer's channel as ordinary water.
- v44: the balance bot breaks quarry rocks holding the ore its next purchase needs before going down the Hollow, and forages Cragmoor; over 15 runs gold at the end of year 1 rises about 19% (summer +41%) as it spends less time in the Hollow and more fishing.
- v43: crab pots and the gold pan still work only on the Wilds pond, not the sea or the river.
- v43: the balance bot walks to the beach and the forest each day for their forage; forage income rises about 3.75 times and gold at the end of year 1 about 32% over 15 runs.
- v42: the balance bot pans the shimmer spot daily from the start (free ore means less mining and coal buying) and sets two crab pots in year 2; with legendary fish, gold at the end of year 1 rises about 20% over 15 runs.
- v41 roughly doubles the bot's fish income: playing the real bar it lands about 40% of the hardest fish, where the old one-press model gave it about 10%.
- Honey has one flavour; Stardew's flower honey is not modelled.
- Since v29 wood and stone can be bought (10g and 20g), so big wood costs are a gold cost too. In the simulator the bot finishes all but about 4 items of its 2-year shopping list (26 before) and raises far more animals (animal products +160%); year 1 summer and autumn earn 17% less while it buys materials.
- v30 adds wheat and beets to the quest board's crops. The balance bot never grows them, so it fills fewer requests and loses about 10% of crop income in the simulator (checked: with the two crops kept off the board the loss is gone). Real players can grow them for requests.
- Fiber was the bottleneck after wood until v33 (fiber seeds, weeds in the Wilds). The balance bot now cuts the Wilds' weeds when a purchase needs fiber and reaches the loom in 4 of 5 runs, but still not the mill or the helper hut (last on its list); it does not plant fiber seeds.
- Before v34 the bot's farm sometimes had no free 3 by 3 spot for the fish pond; buildings may now go on empty tilled soil.
- The balance bot cooks pan eggs once it has the kitchen and eats them when energy runs low; it does not cook anything else, buy the TV or learn recipes.
- The balance bot never fights (it opens the floor-find chests as it mines down), so combat stays at level 0 in the simulator.
- The balance bot builds the fish pond in year 1 and stocks it with its best catch (about 7,000g of roe by the end of year 2). It does not use the slime pen: gel sells for 5g.
- The balance bot reaches the loom but not the mill in 2 years (the mill needs 4 cloth, from 20 fiber).
- Coop and barn upgrades do not change the buildings' size or art.
- Grazing animals stay in their yards (Stardew's roam the farm). The silo does not cap the hay loft.
- Mine floors have no boss or monster-infested floors yet.
- The balance bot never goes deeper than about floor 8, so the cavern, gold and umbrite and the two new can tiers never appear in the simulator (v382: nor the Cavern's bands, sinking sand or sinkholes; 122c: tools/delve.mjs measures the mines' difficulty instead).
- Trinkets need no combat mastery (Stardew's do); mastery perks arrived in v40 without that gate. The forge does not combine rings or reroll trinkets.
- The lodge has no opening hours; shop hours come with item 22.
- Lodge prices for the dirk, shortsword and boots are fitted by role; the wiki was out of reach when they were set.
- The balance bot opens chests, uses chest bombs where they break the most rocks, has Bram crack its geodes and buys the lodge's club; it does not craft bombs or fight, so it never completes a slaying goal.

## Roadmap

The committed queue lives in `docs/ROADMAP.md`.
