// The town (v46): three shops north of the village. Stardew by role, original names and people.
// Hours and closing days follow Stardew's shops: Pierre's 9:00 to 17:00, shut Wednesdays; the blacksmith 9:00 to
// 16:00; the carpenter 9:00 to 17:00, shut Tuesdays. Every shop shuts on a festival day.
// ui: the dialog each door opens. keeper: the villager who runs it (v49: a neighbour in data/npcs.js).
// 138f: kitchen staples at Fenn's (systems/economy.js buyGrocery). Stardew's general store sells cooking ingredients at
// twice what they sell for (sugar and flour 100g, sell 50g; oil 200g, sell 100g), so milk (sells 125g) is 250g. So the
// Lamplighter's broth can be made before you own a cow (Nuno, December 2026).
export const GROCERIES = { cowmilk: 250 };

export const SHOPS = {
  store: {
    name: "Fenn's Provisions", keeper: 'Wren Fenn', open: 9 * 60, close: 17 * 60, closed: ['Wed'], ui: 'ui:shop',
  },
  smithy: {
    name: 'The Anvil', keeper: 'Corvin', open: 9 * 60, close: 16 * 60, closed: [], ui: 'ui:smithy',
  },
  carpenter: {
    name: "Bram's Carpentry", keeper: 'Bram', open: 9 * 60, close: 17 * 60, closed: ['Tue'], ui: 'ui:carpenter',
    phone: true,   // v47: Bram takes building orders by phone while open (Stardew's Robin)
  },
  // v47. Stardew: the Saloon (Gus), 12:00 to midnight; Harvey's clinic, 9:00 to 15:00.
  tavern: {
    name: 'The Lantern', keeper: 'Hob', open: 12 * 60, close: 24 * 60, closed: [], ui: 'ui:tavern',
  },
  clinic: {
    name: 'Hollowmere Clinic', keeper: 'Doctor Maren', open: 9 * 60, close: 15 * 60, closed: [], ui: 'ui:clinic',
  },
  // v68. Stardew's museum: 8:00 to 18:00, every day.
  museum: {
    name: 'Hollowmere Museum', keeper: 'Curator Aldous', open: 8 * 60, close: 18 * 60, closed: [], ui: 'ui:museum',
  },
  // v69. Stardew's animal shop: 9:00 to 16:00, shut Mondays and Tuesdays.
  ranch: {
    name: "Tamsin's Ranch Supply", keeper: 'Tamsin', open: 9 * 60, close: 16 * 60, closed: ['Mon', 'Tue'], ui: 'ui:ranch',
  },
};

// The tavern (Stardew's Saloon sells dishes at twice their sell price, and a dish of the day).
export const TAVERN = { markup: 2, menu: ['salad', 'bread', 'pizza', 'thymetea'] };
// The clinic. Stardew: energy tonic 1,000g (500 energy, 225 health); fainting costs a doctor's bill of up to 1,000g.
export const CLINIC = { stock: [{ key: 'tonic', cost: 1000 }], billShare: 0.15, billMax: 1000 };
export const DAY_NAMES = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };
