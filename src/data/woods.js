// What grows on the tree tiles of each outdoor map (281), by how tall it may stand there (render/woods.js treeAt): tall
// (deep in), mid (a row in), low (where somebody can be behind it) and lone (by itself in the open). Names are columns
// of woods.png (data/sprites.js WOODS_SHEET); a name given twice grows twice as often. hedge: clipped hedges, one tile
// running into the next (run: where it goes on towards you). The island and the dig site have a jungle of their own (render/jungle.js),
// the Dunes their palms (render/dunesLand.js). A map left out
// grows what the village does.
const HOME = { tall: ['oak', 'beech', 'maple', 'birch'], mid: ['birch', 'maple', 'thorn'], low: ['hazel', 'elder', 'holly', 'briar'], lone: ['birch', 'maple', 'thorn'] };
const GREEN = { tall: ['oak', 'beech', 'oak', 'pine'], mid: ['birch', 'spruce', 'thorn'], low: ['bracken', 'hazel', 'holly', 'elder'], lone: ['birch', 'maple', 'spruce', 'thorn'] };
const HIGH = { tall: ['fir', 'fir2', 'pine'], mid: ['spruce', 'birch', 'spruce'], low: ['sapling', 'gorse', 'bracken'], lone: ['spruce', 'birch', 'pine'] };
export const WOODS = {
  farm: HOME, village: HOME, town: HOME,
  wilds: GREEN, forest: GREEN, grove: GREEN, mountain: HIGH, railway: HIGH,
  mere: { tall: ['beech', 'birch', 'pine'], mid: ['birch', 'thorn'], low: ['bracken', 'elder', 'hazel'], lone: ['birch', 'thorn'] },
  beach: { tall: ['pine'], mid: ['thorn', 'spruce'], low: ['gorse', 'gorse', 'bracken'], lone: ['pine', 'thorn'] },
  // the western woods, full of creatures: their walls are often one tile thick, so what stands in them is narrow or low
  gloamwood: { tall: ['gnarl', 'yew', 'fir2', 'gnarl'], mid: ['spruce', 'sapling', 'holly'], low: ['holly', 'bracken', 'sapling', 'hazel'], lone: ['sapling', 'holly', 'spruce', 'bracken'] },
  tangle: { tall: ['spruce'], mid: ['fern', 'bilberry', 'dogrose'], low: ['dogrose', 'fern', 'bilberry'], lone: ['fern', 'dogrose', 'bilberry'] },   // its paths are one tile wide: small plants only, but for the few spruces deep in a thicket
  briarwild: { tall: ['gnarl', 'yew', 'pine'], mid: ['thorn', 'thorn', 'spruce'], low: ['briar', 'briar', 'holly', 'hazel'], lone: ['thorn', 'briar', 'holly'] },
  maze: { hedge: true, low: ['hedge', 'hedge', 'hedge2'], run: 'hedgerun' },
};
