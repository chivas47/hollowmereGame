# Polish workflow

Polish is not a feature: it has no end, so it needs a budget and a bar. This file is how Claude finds polish work, how Nuno picks it, and how it ships. Shipping uses the feature loop in `CLAUDE.md` unchanged; only finding and triage are new.

## The bar

A find is worth fixing if a player would notice it in the first hour of a session, in one of these groups (worst first):

1. **Broken**: errors, a save that will not load, a stuck dialog, a key that does nothing.
2. **Wrong**: someone drawn over the wrong thing, text clipped or spilling, a tile seam, a light at noon, the wrong season's colours.
3. **Rough**: a missing sound or particle where its siblings have one, an abrupt cut, unclear or inconsistent wording (PROJECT_INSTRUCTIONS rule 8), art that does not match its neighbours.
4. **Nice to have**: anything else. These go to Nuno as ideas, not polish.

New content (a crop, a neighbour, a building) is never polish: it goes on `ROADMAP.md` as a feature.

## 1. Sweep

```bash
node tools/polish_sweep.mjs
```

It plays the real game in Chromium: every map at morning and night, every season on the farm and in town, a phone-sized screen, and every save in `tests/saves/`. It writes `polish/report.md` (errors, failed loads, slow frames, layout spills) and a screenshot per stop in `polish/shots/`. It exits 1 on any error. `--quick` does one stop per map; `--maps farm,town` limits it. The `Polish sweep` GitHub workflow runs it on demand and every Monday and uploads the report.

Since the second sweep it also opens the Bag, Craft, Journal, Friends and Menu panels and every tab in them, and since the third every dialog the game opens with a `ui:` event (shops, talking, sleep, the coach: about fifty); since the fourth, rain, storm, snow and silvermist on the farm, town and Wilds, a floor of each mine zone, and two-player split screen; filled from the late-game save, on a desktop and on a touch phone, and flags text under 16 px. Since v233 (81a) Pixelify Sans ships with the game, so the sweep draws text in the font players see (before, it could not reach Google Fonts and drew the wider monospace fallback). Then look at the screenshots for what a script cannot judge (the list at the end of the report), and play a few in-game minutes in the areas the last few PRs touched.

Creatures have a sweep of their own (roadmap 87b): `node tools/creature_sweep.mjs` (or `--kinds bat,crab`) photographs every kind close up, standing, telling, hurt and falling, into a contact sheet `polish/creatures/creatures.png` with `errors.txt`; exit code 1 on any error. Use it for before and after shots of creature art and effects.

## 2. Log

Each find goes in the backlog below, one row, with the group (1 to 4), where it is (map, dialog, system) and what is wrong in one sentence. Attach the screenshot name. Do not fix while sweeping: a sweep that fixes as it goes never finishes and mixes unrelated changes.

## 3. Triage (Nuno)

Claude groups related finds into batches of about one PR each (one area or one kind, for example "night lighting on six maps") and proposes them as `polish` rows on `ROADMAP.md`, marked `needs decision`. Nuno marks the ones to do `next`. Group 1 finds skip triage: they go on the roadmap as `fix`, `next`.

## 4. Fix

Each batch runs the feature loop in `CLAUDE.md`, with these differences:

- Before and after screenshots of every changed stop in the PR (`--maps` to rerun only those).
- The sweep runs clean on the branch (exit 0) before the PR opens.
- A bug a test can catch gets a test (a save loading, a price, a priority). Pure drawing does not.
- No number changes in a polish PR. If a find is really a balance problem, it becomes its own roadmap item.

## 5. Close

Mark the backlog rows fixed with the PR link. After each merge, the next sweep confirms the fix and may log new finds.

## Backlog

| # | Group | Where | What is wrong | Shot | Status |
|---|---|---|---|---|---|
| 1 | 2 | HUD, phone screen | The goal line's "+2 in the journal" runs off the right edge at 390 px wide. | phone.png | not a bug: the goal line clips with an ellipsis on purpose; the sweep now ignores clipped text |
| 2 | 2 | HUD clock panel | On maps with a long name (Hollowmere Town) the time wraps onto two lines ("10:00" / "pm"). | town-night.png | fixed in 76a (v181) |
| 3 | 3 | Phone screen | The map fills about a quarter of the screen and half the screen below the hotbar is empty. | phone.png | not a bug: the sweep had no touch, so the pad and Use button (v132's thumb zone) were hidden; the sweep now emulates a touch phone |
| 10 | 3 | Phone screen, upright | Two notices (a morning's usual) cover about half of the field until they fade. Moving them needs a design choice: there is no free space on short phones. | phone.png | fixed in 76g (v186): one at a time on narrow screens (Nuno's pick) |
| 4 | 2 | Farm, autumn | The border trees turn orange but the trees inside the farm stay summer green. | farm-Autumn.png | fixed in 76b (v182) |
| 5 | 2 | Farm, winter | Grown trees on the farm show as 1 px poles with no branches; bushes and weeds stay bright summer green on the snow. | farm-Winter.png | fixed in 76b (v182): the alder sheet's bare frames were off by one |
| 6 | 2 | Desert, dig site | Both are ringed by the green forest trees and dotted with green grass tufts on the sand. | desert-morning.png, digsite-morning.png | fixed in 76b (v182) |
| 7 | 3 | Neighbour homes | Hester, Thorne and Sabine have the identical floor plan; Ferran, Kit, Tamsin and Ysolde look nearly the same (starry navy wallpaper, checked kitchen, blue bathroom). Thorne, the mountain hermit, lives in a town cottage interior. | home_hester/thorne/sabine-morning.png | fixed in 76c (v187) |
| 8 | 3 | Town, first visit | One frame took 217 ms on the first stop of the sweep (average 20.8 ms): a hitch when the first big map draws, probably sprite sheets tinting on first use. | town-morning | fixed in 76d (v183): each tree's trunk was copied back from the crowns canvas, a stall per tree (258 in town) |
| 9 | 4 | Farmhouse, renovated | With all renovations the farmhouse is a large bare hall next to furnished neighbour homes. Players furnish it themselves, so this may be intended. | save-v90.png | intended (Nuno, November 2026): furnishing is the player's |
| 11 | 2 | Journal, Calendar tab | Names in day cells break mid-word on a desktop ("Lio's birtha / y", "Midsumm / er Catch") and fall apart on a phone, a letter or two a line ("bir / thd / ay"). | ui-journalBtn-cal.png, ui-phone-journalBtn-cal.png | fixed in 76e (v184) |
| 12 | 2 | Journal, Map tab | Place names break mid-word on a desktop ("Saltreac / h Beach", "Brackenw / ood"); on a phone every place is unreadable ("Vi / ll / ag / e"). | ui-journalBtn-map.png, ui-phone-journalBtn-map.png | fixed in 76e (v184); on a desktop with the fallback font and no hyphenation dictionary "Brackenwood" can still break |
| 13 | 3 | Journal, phone | The twelve tab buttons take five rows, about a third of the dialog, before any content. | ui-phone-journalBtn.png | fixed in 76e (v184) |
| 14 | 3 | Journal, Museum and Fish tabs | Every missing entry is its own line: 23 "Not yet donated", 29 "Not yet caught". A wall of filler under the real list. | ui-journalBtn-museum.png, ui-journalBtn-fish.png | fixed in 76f (v185) |
| 15 | 3 | Journal, Achievements | Loading an old save, achievements already met show "15,000 of 15,000" with nothing marking them earned, and Completion counts them as 0% until the next morning (they are only checked at day start). | ui-journalBtn-ach.png, ui-journalBtn-done.png | fixed in 76f (v185) |
| 16 | 3 | Gold everywhere | Gold is written two ways: "1725356g" and "10000g" in the HUD, Fenn's shop, Bram's carpentry, the Catalogue, the barn and coop, the quest board, the Anvil and Crafting; "1,725,356g" and "5,000g" at the bookseller, Odile's wagon, the casino, the clinic, the coach, the Oasis, the ranch, the tavern, the theatre and the Lamplighter. | dlg-shop.png, dlg-bookseller.png | fixed in 76h (v189): one helper, core/format.js fmtGold |
| 17 | 2 | Talking to a neighbour | The talk dialog has a "Give ..." button for every kind of thing you carry (20 on the late-game save). On a phone they fill the dialog and the neighbour's words are scrolled out of view above; on a desktop they are a wall of buttons under one line. | dlg-talk.png, dlg-phone-talk.png | fixed in 76i (v188): one Give a gift button and a picker (Nuno's pick) |
| 18 | 3 | Silvermist days | The mist banks are flat see-through rectangles with hard edges sliding across the map; they read as a drawing glitch, not fog. | town-mist.png, farm-mist.png | fixed in 76j (v190) |
| 19 | 3 | Animal names | Three default animal names are neighbours' names: a chicken called Pip, a duck called Wren, a strider called Rook. The journal's Animals tab lists "Pip the chicken" next to Pip the boy. | ui-journalBtn-animals.png | fixed in 76m (v219): Poppy, Ripple and Wader for new animals |
| 20 | 2 | Notices over dialogs | On a desktop a long notice (the achievements line after loading a save) sits across the middle of an open dialog for several seconds, covering rows of the Bag, the Fish log and Crafting. | ui-bagBtn-fish.png, ui-craftBtn.png, ui-bagBtn.png | fixed in 76n (v193): notices sit at the top of an open dialog (Nuno's pick) |
| 21 | 3 | Shop rows | In some shops the Buy button sits on its own line under the item instead of at its right: the boathouse (trap and lead bobbers), the boatman and the arcade, while every other row and shop puts it at the right. | dlg-boathouse.png, dlg-arcade.png, dlg-boatman.png | fixed in 76o (v194) |
| 22 | 3 | Quarry and every mine floor | The rocks to break and the ore nodes are flat rounded squares with a few specks; next to the redrawn boulders on the quarry's edge (v204) and every other redrawn sprite they read as placeholders. They come from props.png. | quarry-morning.png, mine-hollow-1.png, mine-hollow-45.png | fixed in 77g (v212) |
| 23 | 3 | Smoke Peak and Ember Vent | Lava is flat red squares with a few orange dashes, and the vent's door and the forge are in the same plain style (props.png). | mine-peak-5.png, mine-vent-5.png | fixed in 77g (v212) |
| 24 | 3 | Greenhouse inside | The glass walls are flat light-blue tiles with one corner glint each (greenhouse.png), unlike the redrawn greenhouse outside (v202). | greenhouse-morning.png | fixed in 77h (v213) |
| 25 | 3 | Village, island, town | Small props are still the old flat style: lamp posts are a thin post and a square, the island's stone plaques and lantern posts plain grey blocks (props.png). | village-morning.png, island-morning.png, town-night.png | fixed in 77g (v212) |
| 26 | 2 | Farm, winter | The weeds keep the little yellow flowers they gained in v198 (debris.png): the winter wash (SEASON_WASH.weeds) shifts only green pixels, so on the snow they are still in bloom. | farm-Winter.png | fixed in 77j (v215) |
| 27 | 2 | Village square | The fountain stands on its own `F` tiles, which draw grass, in the middle of the sandy plaza: its see-through top corners show two green patches on the sand. | village-morning.png | fixed in 77m (v229) |
| 28 | 3 | Farmer two's look picker | Farmer two picks only a shirt and a hair colour: the hair styles, beards and glasses from v222 are on the new game screen but not here, so the second farmer always has short hair. | split.png | fixed in 77n (v229) |
| 29 | 4 | Wardens' Lodge | The slaying goals cover the older monsters only; v228's eight chargers count for nothing there. New content, so a feature idea for Nuno, not polish. | dlg-lodge.png | done as a feature: 80c (v230) |
| 30 | 2 | Every panel, page text | Pixelify Sans joins "fi" and "fl" into ligatures that read as a capital A: "Ash" for fish, "Arst", "Aoor", "1 And a time" on the Bag's Tools tab. Only page text; canvas text is drawn in Verdana. Earlier sweeps drew the fallback font and could not see it. | ui-bagBtn-tools.png | fixed in 77o (v234) |
| 31 | 2 | Bag, controller and keyboard | Every pick (an item, a kind, Pin, Compare, Eat) redraws the dialog and focus lands on Close, so the next d-pad press starts from the bottom: a pad player loses their place after each press. | probe: focus after Enter on a cell = Close | fixed in 77p (v235) |
| 32 | 3 | Bag, Items tab | The search text and the kind picked stay after the Bag closes: typing a search, closing and reopening shows "Nothing matches." with nothing saying why. | probe | fixed in 77p (v235) |
| 33 | 3 | Bag, Items tab | The detail panel sits under the whole grid. Picking an item scrolls to it, which on a phone pushes the picked cell and the tabs off the screen (cell top at -64 px); with a full bag the same happens on a desktop. | ui-phone-bagBtn.png | fixed in 77p (v235) |
| 34 | 3 | Bag, touch | After a tap the Bag redraws and the hover border stays on whichever cell is now under the finger, so it looks like a second item is picked. | probe: phone compare | fixed in 77p (v235) |
| 35 | 3 | Bag, Items tab | Using an item (Eat, Wear, Read, Open) ends a comparison in progress: each action reopens the Bag through `ui:inventory`, which clears it. | probe | fixed in 77p (v235) |
| 36 | 3 | Mountain, the quarry bridge | v238's broken bridge is a dark square on dry ground at the end of the path: no ravine under it, so it reads as a placeholder, not a bridge. | mountain-morning.png | fixed in 77q (v239) |
| 37 | 3 | Creatures, chargers and spitters | The tell (a charger's wind-up, a spitter's glow) flashes the whole body white, the same as being hit, so you cannot tell "about to attack" from "just hurt". Beetle, boar, ram, gloom hound, scuttler, bull, cinder hound, magma ram; the three spitters. | polish/creatures: *-tell.png | fixed in 87d (v264) |
| 38 | 3 | Creatures, every kind | Every defeat ends in the same grey ring and dust, whatever the creature is (gel, bone, ember, shell, smoke). | polish/creatures: *-falling.png | fixed in 87d (v264) |
| 39 | 3 | Creatures, hits | A hit only flashes the creature white; no spark, splash or chip says what it is made of, and the sword leaves no trail on contact. | polish/creatures: *-hurt.png | fixed in 87d (v264) |
| 40 | 2 | Creatures, dark kinds | Near-black creatures all but vanish on their dark floors: burrow beetle, Hollow mite, soot puffs, gloom hound, Hollow spitter, crag spitter, crag shellback, cinder hound, ash swarm; dust devils and the sand spitter melt into the Cavern's sand. | polish/creatures: *-standing.png | fixed in 87c1 (v265) and 87c2 (v268): a lighter rim on the dark kinds, a darker one on the sand-coloured ones |
| 41 | 3 | Creatures, shared shapes | Kinds added in 85d to 85j are recolours of one shape: cave bat, storm wing and firefly moth are the same bat (the moth does not glow); soot puffs, dust devils, ash swarm and bramble sprites one puff; lantern wisp, tomb shade, frost wisp one wisp; three identical spitters. | polish/creatures/creatures.png | fixed in 87c1, 87c2 and 87c3 (v265, v268, v269): every kind has a shape of its own; the firefly moth glows |
| 42 | 3 | Gourd lurker, asleep | Its pumpkin disguise is the pebble crab's rock tinted orange: no stem, ribs or leaf, so it does not read as a pumpkin. | gourd-tell.png | fixed in 87c3 (v269): a pumpkin with ribs, a stem, a leaf and a tendril |
| 43 | 3 | Creatures, every kind | Two animation frames for every walk, hop and flight; the bigger kinds (golem, rams, bulls, wraith) look stiff. | polish/creatures | fixed in 87c1, 87c2 and 87c3 (v265, v268, v269): every kind has four frames |
| 44 | 3 | Wardens' Lodge, Tempering | Each weapon's row is one long sentence (tier, damage, next damage, defeats, materials, gold); on a phone it runs five lines, and materials stay singular ("0 of 5 bone shard"). | dlg-lodge.png, dlg-phone-lodge.png | fixed in 94a (v285) |
| 45 | 3 | The forge | The weapon picker and its line use the plain name ("Old blade: no gems") where the Lodge and the Bag say "Honed old blade" since v282. | dlg-forge.png | fixed in 94a (v285) |
| 46 | 2 | Split screen, farmer two hurt | The red edge flash (v281) covers the whole screen, your half too, when only farmer two is hurt; your half reads as if you were hit. | probe: split hurt | fixed in 94b (v284) |
| 47 | 4 | First mine visit each session | The weapon special's tip shows on the first mine floor of every session, even for a player who has used the special for years. An idea: show it until the special has been used once (saved). | probe: mine-4 | done in 94c (v286), Nuno's pick |
| 48 | 4 | The sweep tools | polish_sweep leaves the Esc menu open behind every dialog it opens with a `ui:` event, and creature_sweep's frozen "hurt" holds v280's squash at its widest; both make shots look worse than play. Tool fixes, no player sees them. | dlg-*.png, creatures.png | the Esc menu half fixed in 140c (closed before each dialog); creature_sweep unchanged |
| 49 | 2 | Phone held sideways | Notices stack three at a time (the one-at-a-time rule tested width under 600 px, and a phone on its side is 844 px wide): they covered 89% of the field on a new farm. | m-landscape-start.png | fixed in 95a (v287) |
| 50 | 2 | Every screen, the goal | The goal sits over the top-left of the field; with your farmer on the top two rows it covers them (Nuno: "sometimes is over my character"). | m-portrait-topleft.png | fixed in 95a (v287): see-through over your farmer |
| 51 | 3 | Phone held upright | The goal and a notice cover 26 to 37% of the 358 x 239 field while about 160 px under the hotbar stays empty. | m-portrait-notices.png | fixed in 95a (v287): they sit there |
| 52 | 3 | Short phone upright (360 x 640) | No room under the hotbar, so the goal and a notice still cover 27 to 42% of the field (see-through only over your farmer). Room would need smaller controls or a smaller hotbar. | m-small-notices.png | 95b (v288): the field back to full width and the goal under the hotbar; notices still over the field there |
| 53 | 4 | Phone held sideways | The field is 390 x 260 on an 844 x 390 screen (46% of the width): the top bar and the hotbar take the height, and the sides beside the pad and Use are empty. A side hotbar would give it about a third more. | m-landscape-start.png | 95c (v290): the hotbar in a column on wide phones |
| 54 | 4 | Phone held upright | The field is as wide as the screen and 24 tiles across, so a tile is 15 px; the space under it can only hold notes. A closer camera on phones (fewer tiles, bigger) would make the farmer and creatures easier to see, but every rule that assumes the 24 x 16 view needs checking. | m-portrait-start.png | 95d (v289): near camera, 18 x 12 tiles |
| 55 | 1 | The sweep itself | Since the opening cutscene, every new-game stop was photographed behind it: 131 of 307 shots were the same black page, so sweeps passed maps they never showed. The mine stops were floor 5, now a camp in both climbs, and no Cavern band past the Drifts. | all map stops | fixed in the sweep (v394): it holds Esc while a cutscene plays; a mine floor in each band |
| 56 | 2 | Smoke Peak, every floor | The Peak is lit like a cave (the dark ring round you), though its bands are open air: "Terraces of ash in the open air", "smoking vents near the summit"; the Lookout is "open to the sky". | mine-peak-2.png, mine-peak-7.png | fixed in 124a (v394) |
| 57 | 3 | Every scrolling dialog and panel | The browser's own grey scrollbar, with arrow buttons, on the wooden frames; a long dialog also showed a sideways bar (the vertical bar's 12 px pushed 6 px of padding over). Reported by Nuno. | scroll-before.png | fixed in 124b (v395) |
| 58 | 2 | The Lantern (tavern), desktop and phone | Its three footer buttons do not fit one row: "The stranger in the corner" wraps onto a second row that floats over the list and covers the last recipe's Buy button. | dlg-tavern.png, dlg-phone-tavern.png | fixed in 140a: a dialog footer is solid below its first 10 px, so a second row of buttons sits on wood, not over the list (every dialog whose buttons wrap) |
| 59 | 2 | Journal, Map tab, desktop | Place names break mid-word again in the shipped font: "Mour / nfield", "Villag / e", "Tangl / e", "Gloam / wood" (find 12, fixed in 76e for the fallback font). | ui-journalBtn-map.png | fixed in 140b |
| 60 | 3 | Journal, Creatures tab | With none met it lists 52 identical "??? Not met yet." rows: the wall of filler 76f took out of the Museum and Fish tabs. | ui-journalBtn-creatures.png, ui-phone-journalBtn-creatures.png | fixed in 140b |
| 61 | 3 | Coop and barn, phone | Animal rows wrap unevenly: "Clementine Chicken, / hearts" and "Wants a / pet" take two lines beside one-line rows. | dlg-phone-coop.png, dlg-phone-barn.png | fixed in 140a: on a phone the kind and hearts take their own line on every row, and "Wants a pet" never breaks |
| 62 | 3 | Bag, phone | The six tabs take four rows and the Items filters four more before the first item; the journal's tabs became one scrolling row in 76e, the Bag's did not. | ui-phone-bagBtn.png | fixed in 140b |
| 63 | 4 | The sweep itself | Every Menu page stop (Sound, Effects, Controls, Farms, Saves, Birthday, Help) photographs the Display page, so those pages (the new Difficulty button included) went unchecked; the profession stop shows the Menu, not the dialog; mine stops keep sanity 23 from the sanity stops, so every mine shot is darkened; a tip or notice from one stop (Getting late, Rain, night creatures) shows at the next stop's morning or snow day. Tool fixes, no player sees them. | ui-menuBtn-*.png, dlg-profession.png, mine-*.png, house-morning.png, town-snow.png | fixed in the sweep (140c): each Menu page opened from the tiles, the menu closed before each dialog, full sanity and no leftover tip or notice at each stop; one stop shows a tip on purpose |
| 64 | 3 | Menu, Farms page | The first button is labelled "Farms" on a page titled "Farms", so it does not say what it does (it opens the save slots). | ui-phone-menuBtn-farms.png | fixed in 140d: Switch farm |
| 65 | 3 | Farm, first-week goal | "Meet the neighbours: the village is west" with the guide arrow at the left edge pointing down; it may point at the exit tile, which would be right. Needs a check. | farm-sanity-8.png | fixed in 140d: it did aim at the exit tile; now a chevron on that tile points west, out of the map (any edge exit, for the guide, the first week and tips) |
| 66 | 3 | The Use prompt, every map | The prompt sits in the tile above the one you face, so facing down it covers your own farmer, and facing up it covers the neighbour's head; since 183f people stand a full tile taller than their tile, so it lands on someone nearly every time you talk. | inside_hall-morning.png ("Talk to Pip") | fixed in 184a ([#580](https://github.com/chivas47/hollowmereGame/pull/580)): over a neighbour's head, under the tile when above would cover you (on the top rows it still goes under, over you) |
| 67 | 4 | The sweep itself, mine stops | The sweep makes the farmer untouchable with hurtT 999, which also draws the hurt tint: in every mine shot the farmer is solid red. Tool fix, no player sees it. | mine-*.png | fixed in the sweep (184b): graceT, not hurtT |
| 68 | 4 | The sweep itself, talk stops | The talk shots are taken while the words are still typing ("The al"), so a neighbour's long line is never checked for spilling or clipping. Tool fix. | dlg-talk.png, dlg-phone-talk.png | fixed in the sweep (184b): typing finished before the shot |
