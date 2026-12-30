// @ts-check
// Lines between the ports of nodes that stand anywhere.

import { labelWidth } from "../Chart/label-layout.js";

/** @typedef {import("./route-links.d.ts").Point} Point */
/** @typedef {import("./route-links.d.ts").Port} Port */
/** @typedef {import("./route-links.d.ts").EditorBox} EditorBox */
/** @typedef {{ x: number; y: number; dx: number; dy: number }} End Where a line meets a node, and the way out of it. */
/** @typedef {{ from: End; to: End; name: string }} Wire */

/** @typedef {{ points: Point[]; from: End; to: End; area: Area; isBack: boolean }} Laid A line that has its way. */
/** @typedef {{ x: number; y: number; width: number; height: number }} Area */

/** How far a line leaves a node before it turns. */
const STUB = 16;
/** Between a line and the node it goes around. */
const AROUND = 12;
/** Between two lines that run beside each other. */
const TO_LINE = 8;
/** The arrow head, and what is free before it. */
const TIP = 12;
const ROUNDS = 4;

/**
 * A port on the side of its node. Those of a side share it evenly.
 *
 * @param {EditorBox} box
 * @param {string | undefined} name
 * @param {"in" | "out"} kind Of the port to take without a name.
 * @returns {End}
 */
export function portPoint(box, name, kind) {
  const { ports } = box;
  const port =
    ports.find((each) => each.kind === kind && each.id === name) ??
    ports.find((each) => each.kind === kind);
  const side = port?.side ?? (kind === "in" ? "left" : "right");
  const beside = ports.filter((each) => each.side === side);
  const at = port ? (beside.indexOf(port) + 1) / (beside.length + 1) : 0.5;
  const x = box.x + box.width * at;
  const y = box.y + box.height * at;
  if (side === "top") return { x, y: box.y, dx: 0, dy: -1 };
  if (side === "bottom") return { x, y: box.y + box.height, dx: 0, dy: 1 };
  if (side === "left") return { x: box.x, y, dx: -1, dy: 0 };
  return { x: box.x + box.width, y, dx: 1, dy: 0 };
}

/**
 * The corners of each line. Those of one port turn at the same place, and
 * others don't turn on top of them. A line goes around the nodes in its way.
 * One that runs back has a way of its own.
 *
 * @param {ReadonlyArray<EditorBox>} boxes
 * @param {ReadonlyArray<{ from: End; to: End; name?: string }>} links
 * @returns {Point[][]}
 */
export function routeLinks(boxes, links) {
  /** @type {Point[][]} */
  const routes = links.map(() => []);
  /** @type {Map<string, number[]>} */
  const byPort = new Map();
  links.forEach((link, i) => {
    if (isBack(link)) return;
    const { from } = link;
    const key = `${from.x} ${from.y} ${from.dx}`;
    byPort.set(key, [...(byPort.get(key) ?? []), i]);
  });
  /** @type {Laid[]} */
  const laid = [];
  for (const own of byPort.values()) {
    const wires = own.map((i) => ({ name: "", ...links[i] }));
    const lanes = links
      .filter((link) => isBack(link) && isSame(link.from, wires[0].from))
      .map((_, i) => STUB + i * AROUND);
    const found = routePort(boxes, wires, laid, lanes);
    own.forEach((link, i) => {
      routes[link] = found[i];
    });
    found.forEach((points, i) =>
      laid.push({ ...wires[i], points, area: spanOf(points), isBack: false }),
    );
  }
  // The shorter ones first, which stay closer to the nodes.
  const back = links
    .map((link, i) => ({ name: "", ...link, i }))
    .filter(isBack)
    .sort((a, b) => lengthOf([a.from, a.to]) - lengthOf([b.from, b.to]));
  for (const { i, ...wire } of back) {
    const points = goBack(boxes, wire, laid);
    routes[i] = points;
    laid.push({ ...wire, points, area: spanOf(points), isBack: true });
  }
  return routes;
}

/**
 * @param {ReadonlyArray<EditorBox>} boxes
 * @param {ReadonlyArray<Wire>} wires From one port.
 * @param {ReadonlyArray<Laid>} laid
 * @param {ReadonlyArray<number>} lanes Where those that run back from it turn.
 */
function routePort(boxes, wires, laid, lanes) {
  const ahead = wires.filter(isAhead);
  const turn = turnOf(boxes, ahead, laid, lanes);
  return wires.map((wire) => {
    if (isAhead(wire)) {
      const points = turnAt(wire, turn);
      if (countHits(points, boxes).length === 0) return clean(points);
    }
    return goAround(boxes, wire, laid);
  });
}

/** @param {{ from: End; to: End }} wire */
function isAhead({ from, to }) {
  if (from.dx + to.dx !== 0 || from.dy + to.dy !== 0) return false;
  return !isBack({ from, to });
}

/** @param {{ from: End; to: End }} wire */
function isBack({ from, to }) {
  return (to.x - from.x) * from.dx + (to.y - from.y) * from.dy < TIP;
}

/**
 * How far out of the port its lines turn: halfway to the nearest node, or
 * sooner for the names that have room on the way in then.
 *
 * @param {ReadonlyArray<EditorBox>} boxes
 * @param {ReadonlyArray<Wire>} wires
 * @param {ReadonlyArray<Laid>} laid
 * @param {ReadonlyArray<number>} lanes
 */
function turnOf(boxes, wires, laid, lanes) {
  if (wires.length === 0) return 0;
  const reaches = wires.map(
    ({ from, to }) =>
      Math.abs(to.x - from.x) * Math.abs(from.dx) +
      Math.abs(to.y - from.y) * Math.abs(from.dy),
  );
  const nearest = Math.min(...reaches);
  const most = Math.max(TIP / 2, nearest - TIP);
  const least = Math.min(most, STUB);
  const named = wires.flatMap(({ from, name }, i) => {
    if (!name || from.dx === 0) return [];
    const at = reaches[i] - TIP - labelWidth(name);
    return at >= least ? [at] : [];
  });
  const wanted = Math.max(least, Math.min(nearest / 2, ...named));
  const steps = [0, 1, -1, 2, -2, 3, -3]
    .map((step) => wanted + step * TO_LINE)
    .filter((at) => at >= least && at <= most);
  let best = wanted;
  let fewest = Number.POSITIVE_INFINITY;
  for (const at of steps) {
    const isInLane = lanes.some((lane) => Math.abs(lane - at) < TO_LINE);
    const cost = wires.reduce(
      (sum, wire) => {
        const points = turnAt(wire, at);
        return (
          sum +
          100 * countHits(points, boxes).length +
          shareOf(points, wire.to, laid)
        );
      },
      isInLane ? 1 : 0,
    );
    if (cost < fewest) {
      fewest = cost;
      best = at;
    }
  }
  return best;
}

/**
 * @param {Wire} wire
 * @param {number} turn
 * @returns {Point[]}
 */
function turnAt({ from, to }, turn) {
  const x = from.x + from.dx * turn;
  const y = from.y + from.dy * turn;
  return from.dx === 0
    ? [from, { x: from.x, y }, { x: to.x, y }, to]
    : [from, { x, y: from.y }, { x, y: to.y }, to];
}

/**
 * Around those that run back from the same port, or to it.
 *
 * @param {ReadonlyArray<EditorBox>} boxes
 * @param {Wire} wire
 * @param {ReadonlyArray<Laid>} laid
 */
function goBack(boxes, wire, laid) {
  const beside = laid.filter(
    (other) =>
      other.isBack &&
      (isSame(other.from, wire.from) || isSame(other.to, wire.to)),
  );
  if (beside.length === 0) return goAround(boxes, wire, laid);
  const outer = {
    from: beside.filter((other) => isSame(other.from, wire.from)).length,
    to: beside.filter((other) => isSame(other.to, wire.to)).length,
    side: sideOf(beside[0].points, beside[0].from),
  };
  return goAround(boxes, wire, laid, outer);
}

/**
 * The shortest way that is behind the fewest nodes, along the sides of those
 * that are in the way.
 *
 * @param {ReadonlyArray<EditorBox>} boxes
 * @param {Wire} wire
 * @param {ReadonlyArray<Laid>} laid
 * @param {{ from: number; to: number; side: number }} [outer] How many lines it goes around at its ends, and on which side.
 */
function goAround(boxes, wire, laid, outer = { from: 0, to: 0, side: 0 }) {
  const { from, to } = wire;
  const [out, back] = [STUB + outer.from * AROUND, STUB + outer.to * AROUND];
  const a = { x: from.x + from.dx * out, y: from.y + from.dy * out };
  const b = { x: to.x + to.dx * back, y: to.y + to.dy * back };
  const lanes = Array.from(
    { length: 2 + outer.from + outer.to },
    (_, i) => (i + 1) * AROUND,
  );
  const xs = new Set([a.x, b.x, (a.x + b.x) / 2]);
  const ys = new Set([a.y, b.y, (a.y + b.y) / 2]);
  /** @type {Set<EditorBox>} */
  const passed = new Set();
  /** @param {ReadonlyArray<EditorBox>} some */
  const pass = (some) => {
    for (const box of some) {
      passed.add(box);
      for (const by of lanes) {
        xs.add(box.x - by);
        xs.add(box.x + box.width + by);
        ys.add(box.y - by);
        ys.add(box.y + box.height + by);
      }
    }
  };
  pass(boxes.filter((box) => touches(box, from) || touches(box, to)));

  /** @type {Point[]} */
  let best = [];
  for (let round = 0; round < ROUNDS; round++) {
    let fewest = Number.POSITIVE_INFINITY;
    const ways = [
      ...[...xs].map((x) => [
        { x, y: a.y },
        { x, y: b.y },
      ]),
      ...[...ys].map((y) => [
        { x: a.x, y },
        { x: b.x, y },
      ]),
    ];
    for (const way of ways) {
      const points = [from, a, ...way, b, to];
      // The cheap parts first, since most ways are longer than the best.
      let cost =
        lengthOf(points) +
        10 * clean(points).length +
        10_000 * countReturns(points);
      if (cost >= fewest) continue;
      cost += 1000 * countHits(points, boxes).length;
      if (cost >= fewest) continue;
      cost += 20 * shareOf(points, to, laid);
      if (cost >= fewest) continue;
      if (outer.side !== 0 && sideOf(points, from) !== outer.side) cost += 100;
      cost += 200 * countShared(points, wire, laid);
      if (cost >= fewest) continue;
      fewest = cost;
      best = points;
    }
    const inTheWay = countHits(best, boxes).filter((box) => !passed.has(box));
    if (inTheWay.length === 0) break;
    pass(inTheWay);
  }
  return clean(best);
}

/**
 * @param {EditorBox} box
 * @param {Point} point
 */
function touches({ x, y, width, height }, point) {
  return (
    point.x >= x &&
    point.x <= x + width &&
    point.y >= y &&
    point.y <= y + height
  );
}

/**
 * The nodes a line is behind. Its first and last part leave and reach one.
 *
 * @param {ReadonlyArray<Point>} points
 * @param {ReadonlyArray<EditorBox>} boxes
 */
function countHits(points, boxes) {
  const span = spanOf(points);
  return boxes.filter((box) => {
    if (!isNear(span, box)) return false;
    const { x, y, width, height } = box;
    return points.some((end, i) => {
      const start = points[i - 1];
      return (
        start !== undefined &&
        Math.min(start.x, end.x) < x + width &&
        Math.max(start.x, end.x) > x &&
        Math.min(start.y, end.y) < y + height &&
        Math.max(start.y, end.y) > y
      );
    });
  });
}

/**
 * @param {ReadonlyArray<Point>} points
 * @returns {Area}
 */
function spanOf(points) {
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

/**
 * @param {Area} a
 * @param {Area} b
 */
function isNear(a, b) {
  return (
    a.x <= b.x + b.width + TO_LINE &&
    b.x <= a.x + a.width + TO_LINE &&
    a.y <= b.y + b.height + TO_LINE &&
    b.y <= a.y + a.height + TO_LINE
  );
}

/**
 * How often a line goes back the way it came.
 * @param {ReadonlyArray<Point>} points
 */
function countReturns(points) {
  const own = points.filter(
    ({ x, y }, i) => i === 0 || x !== points[i - 1].x || y !== points[i - 1].y,
  );
  return own.filter((point, i) => {
    const [before, next] = [own[i - 1], own[i + 1]];
    if (!before || !next) return false;
    return (
      (point.x - before.x) * (next.x - point.x) < 0 ||
      (point.y - before.y) * (next.y - point.y) < 0
    );
  }).length;
}

/** @param {ReadonlyArray<Point>} points */
function lengthOf(points) {
  return points.reduce((sum, { x, y }, i) => {
    const before = points[i - 1] ?? { x, y };
    return sum + Math.abs(x - before.x) + Math.abs(y - before.y);
  }, 0);
}

/**
 * How many other lines a line is on top of, but for those to the same port,
 * which it may join.
 *
 * @param {ReadonlyArray<Point>} points
 * @param {End} to
 * @param {ReadonlyArray<Laid>} laid
 */
function shareOf(points, to, laid) {
  const span = spanOf(points);
  return laid.filter(
    (other) =>
      isNear(span, other.area) &&
      (other.to.x !== to.x || other.to.y !== to.y) &&
      points.some(
        (end, i) =>
          i > 0 &&
          other.points.some(
            (at, j) =>
              j > 0 && isOnTop(points[i - 1], end, other.points[j - 1], at),
          ),
      ),
  ).length;
}

/**
 * How many lines that run back a line is on top of or too near to, but for
 * where they leave or reach the same port.
 *
 * @param {ReadonlyArray<Point>} points
 * @param {Wire} wire
 * @param {ReadonlyArray<Laid>} laid
 */
function countShared(points, wire, laid) {
  if (!isBack(wire)) return 0;
  const span = spanOf(points);
  return laid.filter((other) => {
    if (!other.isBack || !isNear(span, other.area)) return false;
    const ends = /** @type {const} */ ([
      isSame(other.from, wire.from) ? 1 : 0,
      isSame(other.to, wire.to) ? -1 : undefined,
    ]);
    const theirs = other.points.slice(...ends);
    return points
      .slice(...ends)
      .some(
        (end, i, own) =>
          i > 0 &&
          theirs.some(
            (at, j) =>
              j > 0 && isOnTop(own[i - 1], end, theirs[j - 1], at, AROUND),
          ),
      );
  }).length;
}

/**
 * @param {Point} a
 * @param {Point} b
 */
function isSame(a, b) {
  return a.x === b.x && a.y === b.y;
}

/**
 * Which way a line goes around: -1 for up or left, and 1 for down or right.
 *
 * @param {ReadonlyArray<Point>} points
 * @param {End} from
 */
function sideOf(points, from) {
  const far = points.map(({ x, y }) =>
    from.dx === 0 ? x - from.x : y - from.y,
  );
  return Math.sign(Math.max(...far) + Math.min(...far));
}

/**
 * @param {Point} a
 * @param {Point} b
 * @param {Point} c
 * @param {Point} d
 * @param {number} [apart] What is far enough.
 */
function isOnTop(a, b, c, d, apart = TO_LINE / 2) {
  /** @type {(from: number, to: number, start: number, end: number) => boolean} */
  const meet = (from, to, start, end) =>
    Math.min(Math.max(from, to), Math.max(start, end)) -
      Math.max(Math.min(from, to), Math.min(start, end)) >
    1;
  if (a.x === b.x && c.x === d.x)
    return Math.abs(a.x - c.x) < apart && meet(a.y, b.y, c.y, d.y);
  if (a.y === b.y && c.y === d.y)
    return Math.abs(a.y - c.y) < apart && meet(a.x, b.x, c.x, d.x);
  return false;
}

/**
 * Without points that are twice or in the middle of a straight line.
 * @param {ReadonlyArray<Point>} points
 */
function clean(points) {
  /** @type {Point[]} */
  const left = [];
  for (const { x, y } of points) {
    const last = left[left.length - 1];
    if (last && last.x === x && last.y === y) continue;
    const before = left[left.length - 2];
    const isStraight =
      before &&
      ((before.x === last.x && last.x === x) ||
        (before.y === last.y && last.y === y));
    if (isStraight) left.pop();
    left.push({ x, y });
  }
  return left;
}
