// @ts-check
// The names of the links, beside their lines.

import { twoLines } from "../Chart/axis-names.js";
import { fitLabel, labelWidth } from "../Chart/label-layout.js";

/** @typedef {import("./route-links.d.ts").Point} Point */
/** @typedef {import("./route-links.d.ts").EditorBox} EditorBox */
/** @typedef {import("./link-names.d.ts").LinkName} LinkName */
/** @typedef {{ x: number; y: number; width: number; height: number }} Area */
/** @typedef {{ lines: string[]; isCut: boolean }} Words */
/** @typedef {LinkName & { isInLine?: boolean }} Place */

/** Between a name and its line, or a node. */
const GAP = 8;
/** The arrow head, and what is free before it. */
const TIP = 12;
const LINE = 16;
/** The most a name takes where nothing else sets its room. */
const MOST = 160;
/** What is left of a name that is cut. One that is shorter never is. */
const LEAST = 56;

/**
 * Where the names of the links stand: over the run into the node, where the
 * links of one port are apart, or else beside the upright run. That of a line
 * that goes around is on its outer side. Each keeps off the nodes, the other
 * names and the other lines, and is cut only where it can't.
 *
 * @param {ReadonlyArray<ReadonlyArray<Point>>} lines
 * @param {ReadonlyArray<string>} names Empty for a link without one.
 * @param {ReadonlyArray<EditorBox>} boxes
 * @returns {Array<LinkName | null>}
 */
export function placeNames(lines, names, boxes) {
  /** @type {Area[]} */
  const taken = [];
  const runs = lines.map(runsOf);
  return lines.map((points, i) => {
    if (!names[i]) return null;
    const others = runs.flatMap((own, j) => (j === i ? [] : own));
    /** @type {Place | null} */
    let best = null;
    let fewest = Number.POSITIVE_INFINITY;
    placesFor(points, runs[i], names[i], boxes).forEach((place, at) => {
      const own = nameArea(place);
      const cost =
        1000 * countOver(own, boxes) +
        500 * countOver(own, taken) +
        (place.isCut ? 400 : 0) +
        (place.isInLine ? 0 : 200 * countOver(own, runs[i])) +
        100 * countOver(own, others) +
        at;
      if (cost >= fewest) return;
      fewest = cost;
      best = place;
    });
    if (best) taken.push(nameArea(best));
    return best;
  });
}

/** @param {Pick<LinkName, "x" | "y" | "lines" | "anchor">} name */
export function nameArea({ x, y, lines, anchor }) {
  const width = Math.max(...lines.map((line) => labelWidth(line)));
  const left = { start: x, middle: x - width / 2, end: x - width }[anchor];
  return {
    x: left,
    y: y - 11,
    width,
    height: 14 + (lines.length - 1) * LINE,
  };
}

/**
 * The places for a name, the best first.
 *
 * @param {ReadonlyArray<Point>} points
 * @param {ReadonlyArray<Area>} runs
 * @param {string} name
 * @param {ReadonlyArray<EditorBox>} boxes
 * @returns {Place[]}
 */
function placesFor(points, runs, name, boxes) {
  if (runs.length > 3) return aroundPlaces(runs, name, boxes);
  const last = runs[runs.length - 1];
  const turn = runs.length === 3 ? runs[1] : undefined;
  const tip = points[points.length - 1];
  const right = Math.sign(tip.x - points[points.length - 2].x);
  if (right === 0)
    return [
      ...besidePlaces(last, name, boxes),
      ...(turn ? acrossPlaces(turn, name, turn.width) : []),
    ];

  const free = last.width - TIP - (turn ? 0 : GAP);
  const end = tip.x - right * TIP;
  const middle = { ...last, x: end - (right * free) / 2, width: 0 };
  // It may cross the turn, but not the node the link comes from.
  const whole = Math.abs(tip.x - points[0].x) - TIP - GAP;
  const width = labelWidth(name);
  return [
    ...(width > free && turn && width <= LEAST
      ? []
      : acrossPlaces(middle, name, free)),
    ...(turn ? besidePlaces(turn, name, boxes) : []),
    ...(width > free && width <= whole
      ? acrossPlaces(
          { ...last, x: end - (right * width) / 2, width: 0 },
          name,
          width,
        )
      : []),
  ];
}

/**
 * Along a line that goes around, first at its longest run, and on the side
 * that is away from its ends.
 *
 * @param {ReadonlyArray<Area>} runs
 * @param {string} name
 * @param {ReadonlyArray<EditorBox>} boxes
 */
function aroundPlaces(runs, name, boxes) {
  const ends = [runs[0], runs[runs.length - 1]].map(centerOf);
  const middle = {
    x: (ends[0].x + ends[1].x) / 2,
    y: (ends[0].y + ends[1].y) / 2,
  };
  return [...runs]
    .sort((a, b) => b.width + b.height - a.width - a.height)
    .flatMap((run, i) => {
      if (run.height > run.width)
        return besidePlaces(run, name, boxes, run.x < middle.x);
      if (i > 0 && run.width < labelWidth(name)) return [];
      return acrossPlaces(run, name, Math.max(MOST, run.width), {
        isUnderFirst: run.y > middle.y,
        isInLine: true,
      });
    });
}

/**
 * Over a level run, and under it.
 *
 * @param {Area} run
 * @param {string} name
 * @param {number} room
 * @param {{ isUnderFirst?: boolean; isInLine?: boolean }} [options] A line that goes around may have its name in it, where another is beside it.
 * @returns {Place[]}
 */
function acrossPlaces(run, name, room, options = {}) {
  const parts = run.width > 0 ? [0.5, 0.25, 0.75] : [0.5];
  return wordsFor(name, room).flatMap((words) => {
    const over = run.y - GAP - (words.lines.length - 1) * LINE;
    const under = run.y + 2 * GAP;
    const sides = options.isUnderFirst ? [under, over] : [over, under];
    return parts.flatMap((part) => {
      /** @type {Place} */
      const place = {
        ...words,
        x: run.x + run.width * part,
        y: 0,
        anchor: "middle",
      };
      const beside = sides.map((y) => ({ ...place, y }));
      return options.isInLine && words.lines.length === 1
        ? [...beside, { ...place, y: run.y + 4, isInLine: true }]
        : beside;
    });
  });
}

/**
 * At the right of an upright run, and at its left.
 *
 * @param {Area} run
 * @param {string} name
 * @param {ReadonlyArray<EditorBox>} boxes
 * @param {boolean} [isLeftFirst]
 * @returns {Place[]}
 */
function besidePlaces(run, name, boxes, isLeftFirst = false) {
  /** @type {ReadonlyArray<"start" | "end">} */
  const anchors = isLeftFirst ? ["end", "start"] : ["start", "end"];
  /** @type {Place[]} */
  const whole = [];
  /** @type {Place[]} */
  const cut = [];
  for (const part of [0.5, 0.25, 0.75]) {
    const middle = run.y + run.height * part;
    for (const anchor of anchors) {
      const room = roomBeside(run.x, middle, anchor === "start", boxes);
      for (const words of wordsFor(name, MOST, room)) {
        (words.isCut ? cut : whole).push({
          ...words,
          x: run.x + (anchor === "start" ? GAP : -GAP),
          y: middle + 4 - ((words.lines.length - 1) * LINE) / 2,
          anchor,
        });
      }
    }
  }
  return [...whole, ...cut];
}

/**
 * @param {number} x
 * @param {number} middle
 * @param {boolean} isRight
 * @param {ReadonlyArray<EditorBox>} boxes
 */
function roomBeside(x, middle, isRight, boxes) {
  const gaps = boxes
    .filter(
      (box) => box.y < middle + LINE && box.y + box.height > middle - LINE,
    )
    .map((box) => (isRight ? box.x - x : x - box.x - box.width))
    .filter((gap) => gap >= 0);
  return Math.max(LEAST, Math.min(MOST, ...gaps.map((gap) => gap - 2 * GAP)));
}

/**
 * A name on one line, on two, and cut.
 *
 * @param {string} name
 * @param {number} room
 * @param {number} [least] The room of one that is cut.
 * @returns {Words[]}
 */
function wordsFor(name, room, least = room) {
  if (labelWidth(name) <= LEAST) return [{ lines: [name], isCut: false }];
  /** @type {Words[]} */
  const found = [];
  if (labelWidth(name) <= room) found.push({ lines: [name], isCut: false });
  // Its own estimate has nothing to spare.
  const two = twoLines(name, Math.min(room, labelWidth(name) - 1) - 4);
  if (two && two.length === 2) found.push({ lines: two, isCut: false });
  if (labelWidth(name) > least)
    found.push({ lines: cutName(name, Math.max(LEAST, least)), isCut: true });
  return found;
}

/**
 * The words that fit on a first line, and the start of the others.
 * @param {string} name
 * @param {number} room
 */
function cutName(name, room) {
  const words = name.split(" ");
  let count = words.length;
  while (count > 0 && labelWidth(words.slice(0, count).join(" ")) > room)
    count--;
  return count === 0
    ? [fitLabel(name, room)]
    : [
        words.slice(0, count).join(" "),
        fitLabel(words.slice(count).join(" "), room),
      ];
}

/** @param {Area} area */
function centerOf({ x, y, width, height }) {
  return { x: x + width / 2, y: y + height / 2 };
}

/**
 * The parts of a line, as areas without a width or a height.
 * @param {ReadonlyArray<Point>} points
 * @returns {Area[]}
 */
function runsOf(points) {
  return points.slice(1).map((end, i) => {
    const start = points[i];
    return {
      x: Math.min(start.x, end.x),
      y: Math.min(start.y, end.y),
      width: Math.abs(start.x - end.x),
      height: Math.abs(start.y - end.y),
    };
  });
}

/**
 * @param {Area} own
 * @param {ReadonlyArray<Area>} areas
 */
function countOver(own, areas) {
  return areas.filter(
    ({ x, y, width, height }) =>
      x < own.x + own.width &&
      x + width > own.x &&
      y < own.y + own.height &&
      y + height > own.y,
  ).length;
}
