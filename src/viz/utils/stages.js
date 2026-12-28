// @ts-check

/** Sums of fractions leave a rest that isn't a change. */
const NOISE = 1e-9;

/** @param {number} value */
function amount(value) {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/**
 * The stages of both runs, each once. One that only the second run has goes
 * after the stage before it there.
 *
 * @template {string | number} Id
 * @param {ReadonlyArray<import("./stages.d.ts").Stage<Id>>} first
 * @param {ReadonlyArray<import("./stages.d.ts").Stage<Id>>} second
 */
function lineUp(first, second) {
  const all = [...first];
  let place = 0;
  for (const stage of second) {
    const found = all.findIndex(({ id }) => id === stage.id);
    if (found === -1) all.splice(place, 0, stage);
    place = found === -1 ? place + 1 : found + 1;
  }
  return all;
}

/**
 * Where the stages of one run start and end. A stage it doesn't have is a
 * point at the end of the one before.
 *
 * @template {string | number} Id
 * @param {ReadonlyArray<import("./stages.d.ts").Stage<Id>>} stages
 * @param {ReadonlyArray<import("./stages.d.ts").Stage<Id>>} all
 * @param {number} most
 */
function placeRun(stages, all, most) {
  const pct = (/** @type {number} */ value) =>
    most > 0 ? (value / most) * 100 : 0;
  /** @type {Map<Id, import("./stages.d.ts").StagePart>} */
  const parts = new Map();
  let end = 0;
  for (const stage of stages) {
    const value = amount(stage.value);
    parts.set(stage.id, {
      value,
      missing: false,
      startPct: pct(end),
      endPct: pct(end + value),
    });
    end += value;
  }
  let at = 0;
  for (const { id } of all) {
    const part = parts.get(id);
    if (part) at = part.endPct;
    else parts.set(id, { value: 0, missing: true, startPct: at, endPct: at });
  }
  return parts;
}

/**
 * Match the stages of two runs by `id`, on the scale of the longer run.
 *
 * @template {string | number} Id
 * @param {ReadonlyArray<import("./stages.d.ts").Stage<Id>>} first
 * @param {ReadonlyArray<import("./stages.d.ts").Stage<Id>>} second
 * @returns {import("./stages.d.ts").StageComparison<Id>}
 */
export function compareStages(first, second) {
  const sum = (/** @type {typeof first} */ stages) =>
    stages.reduce((total, { value }) => total + amount(value), 0);
  const all = lineUp(first, second);
  const totals = /** @type {[number, number]} */ ([sum(first), sum(second)]);
  const most = Math.max(...totals);
  const before = placeRun(first, all, most);
  const after = placeRun(second, all, most);

  /** @type {Id | null} */
  let largest = null;
  let size = 0;
  const stages = all.map(({ id, label }) => {
    const parts = /** @type {import("./stages.d.ts").StageChange["parts"]} */ ([
      before.get(id),
      after.get(id),
    ]);
    const difference = parts[1].value - parts[0].value;
    const change = Math.abs(difference) > most * NOISE ? difference : 0;
    if (Math.abs(change) > size + most * NOISE) {
      largest = id;
      size = Math.abs(change);
    }
    return { id, label, parts, change };
  });
  return {
    stages,
    totals,
    totalPcts: /** @type {[number, number]} */ (
      totals.map((total) => (most > 0 ? (total / most) * 100 : 0))
    ),
    largest,
  };
}

/**
 * A band leans when what comes before it changed, so its corners are not all
 * free for text.
 *
 * @param {readonly [import("./stages.d.ts").StagePart, import("./stages.d.ts").StagePart]} parts
 * @param {number} textShare The height of the text, as a part of the band's.
 */
export function bandRoom([top, bottom], textShare) {
  const at = (/** @type {"startPct" | "endPct"} */ edge) =>
    [-1, 1].map(
      (side) =>
        top[edge] + (bottom[edge] - top[edge]) * (0.5 + (side * textShare) / 2),
    );
  const startPct = Math.max(...at("startPct"));
  const endPct = Math.min(...at("endPct"));
  return endPct > startPct ? { startPct, endPct } : null;
}
