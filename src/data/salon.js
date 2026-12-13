// 180i: Esme's mirror (systems/salon.js, the look and face tabs of ui/creation.js) and the looks you unlock. Nuno:
// Esme does hair and faces at her cottage; one price a visit for everything, as Stardew's shrine charges for a new
// look (500g); only new looks are locked, so nothing anyone has today is taken away.
export const SALON = { cost: 500, who: 'esme' };

// Hairstyles you choose once you have the style card (a festival stall sells it; G.S.looksOwned 'hair:<k>'). The
// new game screen and Randomise leave them out; Esme cuts them for anyone holding the card.
export const LOCKED_HAIR = ['pigtails', 'swept'];
export const lookKey = (kind, k) => `${kind}:${k}`;
