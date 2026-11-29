# 121: Floors that ask different things

Nuno (November 2026), after the bands (120): the floors still feel repetitive; each needs something that makes the
gameplay loop itself distinct.

## Why the bands were not enough

Roadmap 120 changed where you are (look, shape, a hazard per band) but not what a floor asks of you. On every floor
in every band the loop is the same: break rocks until the ladder shows, go down. Same goal, same decision (none),
same reward. A floor in the Frost Halls and one in the Rootways play alike once the novelty of the place wears off.

## How other games keep floors fresh

| Game | What changes floor to floor | Takeaway |
|---|---|---|
| Hades | Each exit door shows the reward behind it; rooms are fights, shops, fountains, elite or challenge rooms | A choice at every exit turns each floor into a decision about risk and reward |
| Dead Cells | Cursed chests, timed doors, elite rooms, locked vaults with keys carried by enemies | Optional risk for reward inside the floor |
| Spelunky 2 | Shops, locked chests and keys, ghosts after a time, special rooms | A floor can have its own goal and its own clock |
| Stardew's mines | Rare infested, treasure and mushroom floors | Too rare: the mines are known for feeling samey |

## The plan

Every Hollow floor has a **type**: a goal, how the way down opens, and a reward. When the way down opens, **two
ladders** appear, each marked with the type of the floor it leads to (as Hades marks its doors); harder types promise
a chest. A line on the HUD says the floor's goal and progress. Arriving by the lift or the entrance gives a plain
floor (or a busy one, as before), so the choice is about pushing on.

| Type | Goal | Way down | Reward | From |
|---|---|---|---|---|
| plain | find the ladder | under one of the rocks (as before) | none | 1 |
| clear | defeat every creature (a busy floor) | opens when the last falls | a chest | 10 |
| key | a marked creature carries the key | a locked hatch | a chest by the hatch | 5 |
| ambush | optional: open a cursed chest and survive two waves | in sight from the start | the chest itself, rich | 8 |

Landmarks and guardian floors stay as they are (the ladder before them offers no choice).

## Delivery

| Item | What |
|---|---|
| 121a | Floor types (data/floors.js), two marked ladders at every exit, the HUD goal, and the clear, key and ambush types |
| 121b | More types: a collapsing floor (reach the ladder before it falls), a rune circuit (step on every rune), a lost miner (find them for a reward) |
| 121c | One floor type unique to each band, built on its mechanic (a fishing floor in the galleries, an ice race, a floor of braziers to light, an eruption to outrun, a great crystal song) |
