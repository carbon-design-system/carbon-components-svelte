// @ts-check

/**
 * A creature is five rows of five cells, the same on both sides. A digit is
 * a row: 4 for the outer cells, 2 for the inner ones, 1 for the middle one.
 * The third row has the eyes. Within a family, which shares its first row,
 * two creatures differ in at least three cells.
 */
const FAMILIES = [
  ["27572", "23577", "27531", "26575", "23571", "27566", "23574"],
  ["17575", "13577", "17562", "17531", "17532", "13574", "17576"],
  ["76575", "73574", "77576", "73571", "77573", "73572", "73577"],
  ["47575", "46572", "47531", "47566", "46577", "47563", "47532"],
  ["36574", "37577", "33575", "37571", "33573", "36572", "33576"],
];

const CELLS = [4, 2, 1, 2, 4];
const COUNT = 35;

/**
 * @param {number} creature
 * @param {boolean} shut
 * @returns {string}
 */
export function creaturePath(creature, shut) {
  const index = ((Math.trunc(creature) % COUNT) + COUNT) % COUNT;
  const family = FAMILIES[index % FAMILIES.length];
  const rows = [...family[Math.floor(index / FAMILIES.length)]].map(Number);

  if (shut) {
    // A hole in the middle of the head or the mouth would still look at you.
    rows[1] |= rows[0] & 1;
    rows[2] = 7;
    rows[3] |= rows[4] & 1;
  }

  let path = "";
  for (const [y, row] of rows.entries()) {
    for (let x = 0; x < CELLS.length; x++) {
      const start = x;
      while (row & CELLS[x]) x++;
      if (x > start) path += `M${start} ${y}h${x - start}v1h-${x - start}z`;
    }
  }
  return path;
}
