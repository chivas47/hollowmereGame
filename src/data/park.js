// 205: the town's park and garden (data/maps.js townGrid): boxes [x0, y0, x1, y1] in tiles. A gravel walk rings a pond
// with an island and its bandstand, reached by a footbridge on either side; behind the tavern a hedged garden has one
// way in, under a ruined arch.
export const PARK = {
  ring: [20, 14, 36, 22], pond: [22, 16, 34, 20], island: [26, 17, 30, 19],
  bridges: [[22, 18, 25, 18], [31, 18, 34, 18]],
  links: [[21, 18, 21, 18], [35, 18, 35, 18], [28, 13, 28, 13], [11, 20, 19, 20]],   // to the bridges, the lower lane and the main path
  garden: [1, 18, 9, 22],
};
