// @ts-check

const ASCII = /^[\0-\x7f]*$/;

/**
 * @param {string} text
 * @returns {string}
 */
export function toPlain(text) {
  const lower = text.toLowerCase();
  return ASCII.test(lower)
    ? lower
    : text
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .toLowerCase()
        .replaceAll("ς", "σ");
}

/**
 * @param {string} text
 * @param {string} query
 * @param {number} [limit]
 * @returns {Array<[start: number, end: number]>}
 */
export function findAllText(text, query, limit = Number.POSITIVE_INFINITY) {
  const plainQuery = toPlain(query);
  if (plainQuery === "") return [];

  let plainText = "";
  /** @type {number[] | undefined} Where the letter of each plain one starts. */
  let starts;
  /** @type {number[] | undefined} */
  let ends;
  if (ASCII.test(text)) {
    plainText = toPlain(text);
  } else {
    // A letter can have another length without its accent.
    starts = [];
    ends = [];
    let offset = 0;
    for (const char of text) {
      const plain = toPlain(char);
      const end = offset + char.length;
      for (let i = 0; i < plain.length; i++) {
        starts.push(offset);
        ends.push(end);
      }
      // An accent of its own belongs to the letter before it.
      if (plain === "" && ends.length > 0) ends[ends.length - 1] = end;
      plainText += plain;
      offset = end;
    }
  }

  /** @type {Array<[start: number, end: number]>} */
  const ranges = [];
  let at = plainText.indexOf(plainQuery);
  while (at !== -1 && ranges.length < limit) {
    const last = at + plainQuery.length;
    ranges.push([starts?.[at] ?? at, ends?.[last - 1] ?? last]);
    at = plainText.indexOf(plainQuery, last);
  }
  return ranges;
}
