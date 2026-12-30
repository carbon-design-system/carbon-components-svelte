// @ts-check
import { widthInTwo } from "../utils/break-name.js";

/** How wide the bar of a name is, in pixels. */
export const BAR = 8;
/** Between two bars of a column. A name is at least as high. */
export const GAP = 16;
/** How often the columns pull each other straight. */
const SWEEPS = 6;
/** From a bar to its name, and between two names that face each other. */
export const TO_NAME = 8;
/** A name has two lines only beside a bar as high as both. */
export const TWO_LINES = 32;

/** @typedef {import("./alluvial-geometry.d.ts").FlowNode} FlowNode */
/** @typedef {import("./alluvial-geometry.d.ts").FlowLink} FlowLink */

/**
 * Put names in columns by the longest way to each, with a ribbon for every
 * link. The height of a name goes with what flows through it. A link that
 * skips a column has a place of its own there, so it doesn't run behind a bar.
 * One that leads back can't be drawn from left to right, and is left out.
 *
 * @param {ReadonlyArray<{ source: string; target: string; value: number }>} links
 * @param {{ width: number; height: number }} size
 * @returns {import("./alluvial-geometry.d.ts").Flow}
 */
export function layoutFlow(links, { width, height: least }) {
  const { nodes, kept } = connect(links);
  if (kept.length === 0)
    return { nodes: [], links: [], columns: 0, height: least };
  const last = setColumns(nodes, kept);
  const ways = kept.map(addPlaces);
  const places = [...nodes, ...ways.flatMap(({ between }) => between)];
  const pieces = ways.flatMap((way) => way.pieces);
  const named = new Set(nodes);

  /** @type {FlowNode[][]} */
  const columns = Array.from({ length: last + 1 }, () => []);
  for (const node of places) {
    node.x = (node.column / last) * (width - BAR);
    columns[node.column].push(node);
  }
  // Many names in a column need more than their gaps.
  const fullest = Math.max(...columns.map((column) => column.length));
  const height = Math.max(least, fullest * GAP * 1.5);
  const scale = Math.min(
    ...columns.map(
      (column) =>
        (height - (column.length - 1) * GAP) /
        column.reduce((sum, { value }) => sum + value, 0),
    ),
  );
  for (const column of columns) {
    column.sort((a, b) => b.value - a.value);
    for (const node of column) node.height = node.value * scale;
    settle(column, height);
  }
  for (const piece of pieces) piece.width = piece.value * scale;

  let alpha = 1;
  for (let i = 0; i < SWEEPS; i++) {
    alpha *= 0.85;
    for (const column of [...columns].reverse())
      pull(column, "outgoing", alpha, height);
    for (const column of columns) pull(column, "incoming", alpha, height);
  }
  const tops = stackEnds(places, pieces);
  kept.forEach((link, i) => {
    link.width = link.value * scale;
    link.path = ribbonPath(ways[i].pieces, tops);
  });
  return {
    nodes: columns.flat().filter((node) => named.has(node)),
    links: kept,
    columns: last + 1,
    height,
  };
}

/**
 * Cut a link in pieces, with a place in each column it passes.
 *
 * @param {FlowLink} link
 * @returns {{ between: FlowNode[]; pieces: FlowLink[] }}
 */
function addPlaces(link) {
  const { source, target, value } = link;
  const between = Array.from(
    { length: target.column - source.column - 1 },
    (_, i) => ({ ...emptyNode(""), column: source.column + 1 + i, value }),
  );
  if (between.length === 0) return { between, pieces: [link] };
  const stops = [source, ...between, target];
  const pieces = stops
    .slice(1)
    .map((stop, i) => ({ ...link, source: stops[i], target: stop }));
  between.forEach((place, i) => {
    place.incoming.push(pieces[i]);
    place.outgoing.push(pieces[i + 1]);
  });
  source.outgoing[source.outgoing.indexOf(link)] = pieces[0];
  target.incoming[target.incoming.indexOf(link)] = pieces[pieces.length - 1];
  return { between, pieces };
}

/**
 * @param {string} name
 * @returns {FlowNode}
 */
function emptyNode(name) {
  return {
    name,
    column: 0,
    value: 0,
    x: 0,
    y: 0,
    height: 0,
    incoming: [],
    outgoing: [],
  };
}

/** @param {ReadonlyArray<{ source: string; target: string; value: number }>} links */
function connect(links) {
  /** @type {Map<string, FlowNode>} */
  const byName = new Map();
  /** @type {FlowLink[]} */
  const kept = [];
  /** @param {string} name */
  const nodeOf = (name) => {
    const node = byName.get(name) ?? emptyNode(name);
    byName.set(name, node);
    return node;
  };
  links.forEach(({ source, target, value }, index) => {
    const from = nodeOf(source);
    const to = nodeOf(target);
    if (reaches(to, from)) return;
    const link = { index, source: from, target: to, value, width: 0, path: "" };
    from.outgoing.push(link);
    to.incoming.push(link);
    kept.push(link);
  });
  const nodes = [...byName.values()].filter((node) => {
    node.value = Math.max(total(node.incoming), total(node.outgoing));
    return node.value > 0;
  });
  return { nodes, kept };
}

/** @param {ReadonlyArray<FlowLink>} links */
function total(links) {
  return links.reduce((sum, { value }) => sum + value, 0);
}

/**
 * Whether there is a way from one name to the other.
 *
 * @param {FlowNode} from
 * @param {FlowNode} to
 */
function reaches(from, to) {
  const seen = new Set([from]);
  for (const node of seen) {
    if (node === to) return true;
    for (const { target } of node.outgoing) seen.add(target);
  }
  return false;
}

/**
 * @param {ReadonlyArray<FlowNode>} nodes
 * @param {ReadonlyArray<FlowLink>} links
 */
function setColumns(nodes, links) {
  // No link leads back, so this ends.
  for (let moved = true; moved;) {
    moved = false;
    for (const { source, target } of links) {
      if (target.column > source.column) continue;
      target.column = source.column + 1;
      moved = true;
    }
  }
  const last = Math.max(...nodes.map(({ column }) => column));
  // Where a flow ends is at the end, and not in the middle of the chart.
  for (const node of nodes) if (node.outgoing.length === 0) node.column = last;
  return last;
}

/**
 * Move the names of a column apart, from the top and then from the bottom.
 *
 * @param {FlowNode[]} column
 * @param {number} height
 */
function settle(column, height) {
  let top = 0;
  for (const node of column) {
    node.y = Math.max(node.y, top);
    top = node.y + node.height + GAP;
  }
  let bottom = height;
  for (const node of [...column].reverse()) {
    node.y = Math.min(node.y, bottom - node.height);
    bottom = node.y - GAP;
  }
}

/**
 * Move the names of a column toward what they are linked to.
 *
 * @param {FlowNode[]} column
 * @param {"incoming" | "outgoing"} side
 * @param {number} alpha
 * @param {number} height
 */
function pull(column, side, alpha, height) {
  const middle = (/** @type {FlowNode} */ node) => node.y + node.height / 2;
  for (const node of column) {
    const links = node[side];
    if (links.length === 0) continue;
    const wanted =
      links.reduce(
        (sum, { source, target, value }) =>
          sum + middle(side === "incoming" ? source : target) * value,
        0,
      ) / total(links);
    node.y += (wanted - middle(node)) * alpha;
  }
  column.sort((a, b) => a.y - b.y);
  settle(column, height);
}

/**
 * Where each link starts and ends. Those of a name are in the order of what
 * they lead to, so they don't cross right beside it.
 *
 * @param {ReadonlyArray<FlowNode>} nodes
 * @param {ReadonlyArray<FlowLink>} links
 */
function stackEnds(nodes, links) {
  /** @type {Map<FlowLink, { from: number; to: number }>} */
  const tops = new Map(links.map((link) => [link, { from: 0, to: 0 }]));
  for (const node of nodes) {
    node.outgoing.sort((a, b) => a.target.y - b.target.y);
    node.incoming.sort((a, b) => a.source.y - b.source.y);
    for (const [side, end] of /** @type {const} */ ([
      ["outgoing", "from"],
      ["incoming", "to"],
    ])) {
      let y = node.y;
      for (const link of node[side]) {
        const top = tops.get(link);
        if (top) top[end] = y;
        y += link.width;
      }
    }
  }
  return tops;
}

/**
 * Along the top of all pieces, and back along the bottom.
 *
 * @param {ReadonlyArray<FlowLink>} pieces
 * @param {ReadonlyMap<FlowLink, { from: number; to: number }>} tops
 */
function ribbonPath(pieces, tops) {
  const curves = pieces.map((piece) => {
    const { from = 0, to = 0 } = tops.get(piece) ?? {};
    const x0 = round(piece.source.x + BAR);
    const x1 = round(piece.target.x);
    const middle = round((x0 + x1) / 2);
    const [y0, y1] = [round(from), round(to)];
    const [y2, y3] = [round(to + piece.width), round(from + piece.width)];
    return {
      start: `${x0},${y0}`,
      there: `C${middle},${y0},${middle},${y1},${x1},${y1}`,
      end: `${x1},${y2}`,
      back: `C${middle},${y2},${middle},${y3},${x0},${y3}`,
    };
  });
  const top = curves.map(({ start, there }) => start + there).join("L");
  const bottom = curves
    .map(({ end, back }) => end + back)
    .reverse()
    .join("L");
  return `M${top}L${bottom}Z`;
}

/** @param {number} value */
function round(value) {
  return Math.round(value * 10) / 10;
}

/**
 * What the left one of two columns of names gets. One side has all its names
 * in one line if the other can still break its own. Otherwise the shorter side
 * leaves the longer one what it doesn't need.
 *
 * @param {number[]} whole The widths in one line.
 * @param {number[]} broken The widths in two.
 * @param {number} room
 */
function shareRoom(whole, broken, room) {
  if (whole[0] + broken[1] <= room) return whole[0];
  if (broken[0] + whole[1] <= room) return room - whole[1];
  return broken[0] < broken[1]
    ? Math.min(broken[0], room / 2)
    : room - Math.min(broken[1], room / 2);
}

/**
 * How much room the names have. All stand on the right of their bars, but
 * those of the last column on the left, so the two before it face each other.
 * The amounts go first, then a name breaks in two lines, then it is cut.
 *
 * @param {import("./alluvial-geometry.d.ts").Flow} flow
 * @param {number} width
 * @param {{ name: (name: string) => number; value: (value: number) => number }} widthOf
 * @returns {{ hasValues: boolean; room: (node: { column: number }) => number }}
 */
export function nameRoom({ nodes, columns }, width, widthOf) {
  if (columns < 2) return { hasValues: true, room: () => width };
  const last = columns - 1;
  const between = (width - BAR) / last - BAR - 2 * TO_NAME;
  /** @param {(node: FlowNode) => number} widthIn */
  const widest = (widthIn) => {
    const widths = Array.from({ length: columns }, () => 0);
    for (const node of nodes)
      widths[node.column] = Math.max(widths[node.column], widthIn(node));
    return widths;
  };
  /** @param {number[]} widths */
  const fits = (widths) =>
    widths.every((own, column) =>
      column === last
        ? true
        : own + (column === last - 1 ? TO_NAME + widths[last] : 0) <= between,
    );
  const hasValues = fits(
    widest(({ name, value }) => widthOf.name(name) + widthOf.value(value)),
  );
  if (hasValues) return { hasValues, room: () => width };
  const facing = between - TO_NAME;
  const whole = widest(({ name }) => widthOf.name(name)).slice(-2);
  const broken = widest(({ name, height }) =>
    height < TWO_LINES ? widthOf.name(name) : widthInTwo(name, widthOf.name),
  ).slice(-2);
  const left = shareRoom(whole, broken, facing);
  return {
    hasValues,
    room: ({ column }) =>
      column < last - 1 ? between : column < last ? left : facing - left,
  };
}
