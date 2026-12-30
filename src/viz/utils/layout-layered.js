// @ts-check
// A layered layout: nodes in ranks, with links that run one way.

/** Between two ranks, and between two nodes of a rank. */
const RANK_GAP = 40;
const NODE_GAP = 24;
/** What a node may take of that gap, for a straight line. */
const LEAST_GAP = 16;
/** Between a line that turns and the ranks before and after it. */
const TO_RANK = 16;
/** Between two lines that turn beside each other. */
const TO_LINE = 8;
const SWEEPS = 8;
const PULLS = 6;
/** The size of the line of a node that is linked to itself. */
const LOOP = 12;
/** How far beside the others a line that runs back meets a node. */
const BACK = 12;

/** @typedef {{ from: number; to: number; link: number; isBack: boolean }} Arc */
/** @typedef {{ rank: number; size: number; lane: string | undefined; at: number }} Cell One place of a rank, for a node or for a line that passes. */
/** @typedef {{ from: number; to: number; isBack: boolean }} Piece Between two cells of ranks that follow each other. */
/** @typedef {{ sources: Set<number>; targets: Set<number>; low: number; high: number; channel: number }} Bundle Lines that turn together. */

/**
 * Put nodes in ranks by the longest way to each, and one that nothing leads to
 * right before the first it leads to. A link that would close a
 * circle runs back. Lines turn between two ranks only, so none is behind a
 * node, and lines that have nothing to do with each other don't share a turn.
 *
 * @param {ReadonlyArray<{ id: string; lane?: string }>} nodes
 * @param {ReadonlyArray<{ source: string; target: string }>} links One for each pair.
 * @param {import("./layout-layered.d.ts").LayeredOptions} options
 * @returns {import("./layout-layered.d.ts").Layered}
 */
export function layoutLayered(nodes, links, options) {
  const { isVertical = false, nodeWidth, nodeHeight } = options;
  const { gap = RANK_GAP } = options;
  const places = new Map(nodes.map(({ id }, i) => [id, i]));
  const ends = links.map(({ source, target }) => ({
    from: places.get(source) ?? -1,
    to: places.get(target) ?? -1,
  }));
  const arcs = cutCircles(nodes.length, ends);
  const order = sortArcs(nodes.length, arcs);
  const closed = new Set(
    (options.collapsed ?? []).flatMap((id) => places.get(id) ?? []),
  );
  const { isKept, hidden } = foldArcs(arcs, order, closed);
  const under = countUnder(arcs, order);
  const kept = arcs.filter(({ from, to }) => isKept[from] && isKept[to]);
  const ranks = rankNodes(
    kept,
    order.filter((node) => isKept[node]),
  );

  const across = isVertical ? nodeWidth : nodeHeight;
  const along = isVertical ? nodeHeight : nodeWidth;
  const { cells, cellOf, ways } = placeCells(nodes, kept, ranks, across);
  const pieces = ways.flatMap((way) => way.pieces);
  const lanes = options.lanes ?? [
    ...new Set(nodes.flatMap(({ lane }) => lane ?? [])),
  ];
  const levels = orderCells(cells, pieces, lanes);
  const bands = lanes.length > 0 ? placeInLanes(cells, levels, lanes) : [];
  if (lanes.length === 0) placeFreely(cells, levels, pieces);
  straighten(cells, levels, ways, bands);

  const { starts, turns } = turnLines(cells, pieces, levels.length, along, gap);
  const breadth = Math.max(
    0,
    ...cells.map(({ at, size }) => at + size),
    ...bands.map(({ high }) => high),
  );
  const length = levels.length > 0 ? starts[levels.length - 1] + along : 0;
  /** @type {(at: number, far: number) => { x: number; y: number }} */
  const point = (at, far) =>
    isVertical
      ? { x: round(at), y: round(far) }
      : { x: round(far), y: round(at) };

  const laid = nodes.flatMap(({ id }, i) => {
    if (!isKept[i]) return [];
    const cell = cells[cellOf[i]];
    return [
      {
        id,
        rank: cell.rank,
        ...point(cell.at, starts[cell.rank]),
        width: nodeWidth,
        height: nodeHeight,
        under: under[i],
        hidden: hidden[i],
        isFolded: closed.has(i),
      },
    ];
  });
  const boxes = new Map(laid.map((node) => [node.id, node]));
  laid.sort((a, b) => a.rank - b.rank || (isVertical ? a.x - b.x : a.y - b.y));

  const routes = ways.map(({ arc, pieces: own }) => {
    const points = own.flatMap((piece) => {
      const { from, to } = piece;
      const start = starts[cells[from].rank] + along;
      const end = starts[cells[to].rank];
      const turn = turns.get(piece);
      const [low, high] = [
        portOf(cells[from], arc.isBack),
        portOf(cells[to], arc.isBack),
      ];
      return [
        point(low, start),
        ...(turn === undefined ? [] : [point(low, turn), point(high, turn)]),
        point(high, end),
      ];
    });
    return {
      ...links[arc.link],
      isBack: arc.isBack,
      points: dropStraight(arc.isBack ? points.reverse() : points),
    };
  });
  const loops = links.flatMap((link) => {
    const box = link.source === link.target && boxes.get(link.source);
    if (!box) return [];
    const right = box.x + box.width - LOOP;
    const [x, y] = [right - LOOP * 1.5, box.y - LOOP];
    return [
      {
        ...link,
        isBack: true,
        points: [
          { x, y: box.y },
          { x, y },
          { x: right, y },
          { x: right, y: box.y },
        ],
      },
    ];
  });

  return {
    nodes: laid,
    links: [...routes, ...loops],
    lanes: bands.map(({ key, low, high }) => {
      const { x, y } = point(low, 0);
      const end = point(high, length);
      return { key, x, y, width: end.x - x, height: end.y - y };
    }),
    width: round(isVertical ? breadth : length),
    height: round(isVertical ? length : breadth),
  };
}

/** @param {number} value */
function round(value) {
  return Math.round(value * 10) / 10;
}

/** @param {Cell} cell */
function middle({ at, size }) {
  return at + size / 2;
}

/**
 * @param {Cell} cell
 * @param {boolean} isBack
 */
function portOf(cell, isBack) {
  return middle(cell) + (isBack ? Math.min(BACK, cell.size / 4) : 0);
}

/**
 * The links without circles: one that leads back to a node on the way to it
 * is turned around.
 *
 * @param {number} count
 * @param {ReadonlyArray<{ from: number; to: number }>} ends
 * @returns {Arc[]}
 */
function cutCircles(count, ends) {
  /** @type {number[][]} */
  const outgoing = Array.from({ length: count }, () => []);
  const hasIncoming = Array.from({ length: count }, () => false);
  ends.forEach(({ from, to }, link) => {
    if (from < 0 || to < 0 || from === to) return;
    outgoing[from].push(link);
    hasIncoming[to] = true;
  });
  /** @type {Set<number>} */
  const back = new Set();
  /** 1 on the way, 2 when done. */
  const state = Array.from({ length: count }, () => 0);
  /** @param {number} root */
  const walk = (root) => {
    if (state[root] > 0) return;
    // Not recursive, since a chain can be longer than the call stack.
    const stack = [{ node: root, next: 0 }];
    state[root] = 1;
    while (stack.length > 0) {
      const top = stack[stack.length - 1];
      const link = outgoing[top.node][top.next];
      top.next += 1;
      if (link === undefined) {
        state[top.node] = 2;
        stack.pop();
        continue;
      }
      const { to } = ends[link];
      if (state[to] === 1) back.add(link);
      if (state[to] > 0) continue;
      state[to] = 1;
      stack.push({ node: to, next: 0 });
    }
  };
  hasIncoming.forEach((has, node) => {
    if (!has) walk(node);
  });
  hasIncoming.forEach((_, node) => walk(node));
  return ends.flatMap(({ from, to }, link) => {
    if (from < 0 || to < 0 || from === to) return [];
    const isBack = back.has(link);
    return [
      isBack
        ? { from: to, to: from, link, isBack }
        : { from, to, link, isBack },
    ];
  });
}

/**
 * The nodes, each after all that lead to it.
 *
 * @param {number} count
 * @param {ReadonlyArray<Arc>} arcs
 */
function sortArcs(count, arcs) {
  const after = group(count, arcs, "from");
  const left = Array.from({ length: count }, () => 0);
  for (const { to } of arcs) left[to] += 1;
  const order = left.flatMap((incoming, node) => (incoming > 0 ? [] : [node]));
  // Grows while it is read.
  for (const node of order)
    for (const { to } of after[node]) {
      left[to] -= 1;
      if (left[to] === 0) order.push(to);
    }
  return order;
}

/**
 * @template {{ from: number; to: number }} T
 * @param {number} count
 * @param {ReadonlyArray<T>} list
 * @param {"from" | "to"} end
 */
function group(count, list, end) {
  /** @type {T[][]} */
  const groups = Array.from({ length: count }, () => []);
  for (const item of list) groups[item[end]].push(item);
  return groups;
}

/**
 * What is left when some nodes are folded: all that is reached without going
 * through one of them.
 *
 * @param {ReadonlyArray<Arc>} arcs
 * @param {ReadonlyArray<number>} order
 * @param {ReadonlySet<number>} closed
 */
function foldArcs(arcs, order, closed) {
  const before = group(order.length, arcs, "to");
  const after = group(order.length, arcs, "from");
  const isKept = order.map(() => true);
  for (const node of order)
    isKept[node] =
      before[node].length === 0 ||
      before[node].some(({ from }) => isKept[from] && !closed.has(from));
  const hidden = order.map((_, node) => {
    if (!closed.has(node) || !isKept[node]) return 0;
    const seen = new Set([node]);
    for (const each of seen)
      for (const { to } of after[each]) if (!isKept[to]) seen.add(to);
    return seen.size - 1;
  });
  return { isKept, hidden };
}

/**
 * How many nodes can only be reached through each, which is what it hides
 * when it is folded.
 *
 * @param {ReadonlyArray<Arc>} arcs
 * @param {ReadonlyArray<number>} order
 */
function countUnder(arcs, order) {
  const before = group(order.length, arcs, "to");
  /** The last node all ways to a node go through, or -1. */
  const gate = order.map(() => -1);
  const depth = order.map(() => 0);
  for (const node of order) {
    const [first, ...others] = before[node].map(({ from }) => from);
    if (first === undefined) continue;
    gate[node] = others.reduce((a, b) => {
      let [one, other] = [a, b];
      while (one !== other) {
        if (one < 0 || other < 0) return -1;
        if (depth[one] >= depth[other]) one = gate[one];
        else other = gate[other];
      }
      return one;
    }, first);
    depth[node] = gate[node] < 0 ? 0 : depth[gate[node]] + 1;
  }
  const under = order.map(() => 0);
  for (const node of [...order].reverse())
    if (gate[node] >= 0) under[gate[node]] += under[node] + 1;
  return under;
}

/**
 * @param {ReadonlyArray<Arc>} arcs
 * @param {ReadonlyArray<number>} order
 * @returns {Map<number, number>}
 */
function rankNodes(arcs, order) {
  const ranks = new Map(order.map((node) => [node, 0]));
  /** @type {Map<number, number[]>} */
  const after = new Map(order.map((node) => [node, []]));
  for (const { from, to } of arcs) after.get(from)?.push(to);
  for (const node of order) {
    const next = (ranks.get(node) ?? 0) + 1;
    for (const to of after.get(node) ?? [])
      ranks.set(to, Math.max(ranks.get(to) ?? 0, next));
  }
  // One that nothing leads to stands right before the first it leads to.
  const reached = new Set(arcs.map(({ to }) => to));
  for (const [node, own] of after)
    if (own.length > 0 && !reached.has(node))
      ranks.set(node, Math.min(...own.map((to) => ranks.get(to) ?? 0)) - 1);
  return ranks;
}

/**
 * A cell for each node, and one in each rank that a link passes.
 *
 * @param {ReadonlyArray<{ lane?: string }>} nodes
 * @param {ReadonlyArray<Arc>} arcs
 * @param {ReadonlyMap<number, number>} ranks
 * @param {number} size
 */
function placeCells(nodes, arcs, ranks, size) {
  /** @type {Cell[]} */
  const cells = [];
  const cellOf = nodes.map(({ lane }, node) => {
    const rank = ranks.get(node);
    return rank === undefined
      ? -1
      : cells.push({ rank, size, lane, at: 0 }) - 1;
  });
  const ways = arcs.map((arc) => {
    const first = cells[cellOf[arc.from]];
    const last = cells[cellOf[arc.to]];
    // It stays in the lane it comes from, and leaves it at the end.
    const between = Array.from({ length: last.rank - first.rank - 1 }, (_, i) =>
      cells.push({
        rank: first.rank + 1 + i,
        size: 0,
        lane: first.lane,
        at: 0,
      }),
    ).map((length) => length - 1);
    const stops = [cellOf[arc.from], ...between, cellOf[arc.to]];
    /** @type {Piece[]} */
    const pieces = stops
      .slice(1)
      .map((to, i) => ({ from: stops[i], to, isBack: arc.isBack }));
    return { arc, between, pieces };
  });
  return { cells, cellOf, ways };
}

/**
 * The cells of each rank, in an order with few lines that cross.
 *
 * @param {ReadonlyArray<Cell>} cells
 * @param {ReadonlyArray<Piece>} pieces
 * @param {ReadonlyArray<string>} lanes
 * @returns {number[][]}
 */
function orderCells(cells, pieces, lanes) {
  const count = cells.reduce((most, { rank }) => Math.max(most, rank + 1), 0);
  /** @type {number[][]} */
  let levels = Array.from({ length: count }, () => []);
  cells.forEach(({ rank }, cell) => levels[rank].push(cell));
  const before = group(cells.length, pieces, "to").map((list) =>
    list.map(({ from }) => from),
  );
  const after = group(cells.length, pieces, "from").map((list) =>
    list.map(({ to }) => to),
  );
  const laneOf = cells.map(({ lane }) => {
    const at = lane === undefined ? -1 : lanes.indexOf(lane);
    return at < 0 ? lanes.length : at;
  });
  const position = cells.map(() => 0);
  const settle = (/** @type {number[]} */ level) =>
    level.forEach((cell, i) => {
      position[cell] = i;
    });
  levels = levels.map((level) => sortBy(level, (cell) => laneOf[cell]));
  levels.forEach(settle);

  let best = levels;
  let fewest = countCrossings(levels, after, position);
  for (let sweep = 0; sweep < SWEEPS && fewest > 0; sweep++) {
    const isDown = sweep % 2 === 0;
    const beside = isDown ? before : after;
    const next = [...levels];
    const ranks = levels.map((_, rank) => rank);
    for (const rank of isDown ? ranks : ranks.reverse()) {
      const means = new Map(
        next[rank].map((cell) => [
          cell,
          beside[cell].length === 0
            ? position[cell]
            : beside[cell].reduce((sum, each) => sum + position[each], 0) /
              beside[cell].length,
        ]),
      );
      next[rank] = sortBy(
        sortBy(next[rank], (cell) => means.get(cell) ?? 0),
        (cell) => laneOf[cell],
      );
      settle(next[rank]);
    }
    levels = next;
    const crossings = countCrossings(levels, after, position);
    if (crossings < fewest) {
      fewest = crossings;
      best = levels;
    }
  }
  return best;
}

/**
 * @param {ReadonlyArray<number>} list
 * @param {(item: number) => number} read
 */
function sortBy(list, read) {
  return [...list].sort((a, b) => read(a) - read(b));
}

/**
 * @param {ReadonlyArray<ReadonlyArray<number>>} levels
 * @param {ReadonlyArray<ReadonlyArray<number>>} after
 * @param {ReadonlyArray<number>} position
 */
function countCrossings(levels, after, position) {
  let crossings = 0;
  for (const level of levels) {
    /** How many lines end at each place of the next rank so far. */
    /** @type {number[]} */
    const ends = [];
    for (const cell of level) {
      const own = after[cell].map((to) => position[to]);
      for (const at of own)
        for (let i = at + 1; i < ends.length; i++) crossings += ends[i] ?? 0;
      for (const at of own) ends[at] = (ends[at] ?? 0) + 1;
    }
  }
  return crossings;
}

/**
 * Move each cell toward the ones it is linked to, in its order.
 *
 * @param {Cell[]} cells
 * @param {ReadonlyArray<ReadonlyArray<number>>} levels
 * @param {ReadonlyArray<Piece>} pieces
 */
function placeFreely(cells, levels, pieces) {
  /** @type {number[][]} */
  const beside = cells.map(() => []);
  for (const { from, to, isBack } of pieces) {
    if (isBack) continue;
    beside[from].push(to);
    beside[to].push(from);
  }
  // Those that run back only place what has no others.
  const own = beside.map(({ length }) => length > 0);
  for (const { from, to, isBack } of pieces) {
    if (!isBack) continue;
    if (!own[from]) beside[from].push(to);
    if (!own[to]) beside[to].push(from);
  }
  for (const level of levels) {
    let at = 0;
    for (const cell of level) {
      cells[cell].at = at;
      at += cells[cell].size + NODE_GAP;
    }
  }
  for (let pull = 0; pull < PULLS; pull++) {
    for (const level of pull % 2 === 0 ? levels : [...levels].reverse()) {
      const wanted = level.map((cell) => {
        const own = beside[cell];
        if (own.length === 0) return cells[cell].at;
        const sum = own.reduce((all, each) => all + middle(cells[each]), 0);
        return sum / own.length - cells[cell].size / 2;
      });
      let least = Number.NEGATIVE_INFINITY;
      const placed = level.map((cell, i) => {
        const at = Math.max(wanted[i], least);
        least = at + cells[cell].size + NODE_GAP;
        return at;
      });
      // Pushed one way only, so the rank goes back by the mean.
      const drift =
        placed.reduce((sum, at, i) => sum + at - wanted[i], 0) /
        Math.max(1, level.length);
      level.forEach((cell, i) => {
        cells[cell].at = placed[i] - drift;
      });
    }
  }
  // A line that turns by a few pixels only looks like a fault.
  for (const level of levels)
    level.forEach((cell, i) => {
      const own = cells[cell];
      const by = beside[cell]
        .filter((each) => cells[each].rank < own.rank)
        .map((each) => middle(cells[each]) - middle(own))
        .sort((a, b) => Math.abs(a) - Math.abs(b))[0];
      if (by === undefined || Math.abs(by) > NODE_GAP) return;
      const before = cells[level[i - 1]];
      const next = cells[level[i + 1]];
      const at = own.at + by;
      const isFree =
        (!before || at >= before.at + before.size + LEAST_GAP) &&
        (!next || at + own.size + LEAST_GAP <= next.at);
      if (isFree) own.at = at;
    });
  const least = Math.min(...cells.map(({ at }) => at));
  for (const cell of cells) cell.at -= least;
}

/**
 * A band for each lane, as wide as its fullest rank.
 *
 * @param {Cell[]} cells
 * @param {ReadonlyArray<ReadonlyArray<number>>} levels
 * @param {ReadonlyArray<string>} lanes
 */
function placeInLanes(cells, levels, lanes) {
  /** @type {Array<string | undefined>} */
  const keys = [...lanes, undefined];
  const isIn = (/** @type {number} */ cell, /** @type {number} */ at) => {
    const { lane } = cells[cell];
    return lane === keys[at] || (at === lanes.length && !isLane(lane));
  };
  const isLane = (/** @type {string | undefined} */ lane) =>
    lane !== undefined && lanes.includes(lane);
  const widthOf = (/** @type {ReadonlyArray<number>} */ own) =>
    own.reduce((sum, cell) => sum + cells[cell].size, 0) +
    NODE_GAP * Math.max(0, own.length - 1);

  let low = 0;
  return keys.flatMap((key, i) => {
    const rows = levels.map((level) => level.filter((cell) => isIn(cell, i)));
    if (rows.every((row) => row.length === 0)) return [];
    const wide = Math.max(...rows.map(widthOf));
    for (const row of rows) {
      let at = low + (wide - widthOf(row)) / 2;
      for (const cell of row) {
        cells[cell].at = at;
        at += cells[cell].size + NODE_GAP;
      }
    }
    const band = { key, low, high: low + wide };
    low += wide + 2 * NODE_GAP;
    return key === undefined ? [] : [{ ...band, key }];
  });
}

/**
 * Give a line that passes ranks one place in all of them where there is room,
 * so it turns twice at most.
 *
 * @param {Cell[]} cells
 * @param {ReadonlyArray<ReadonlyArray<number>>} levels
 * @param {ReadonlyArray<{ between: number[]; pieces: Piece[] }>} ways
 * @param {ReadonlyArray<{ key: string; low: number; high: number }>} bands
 */
function straighten(cells, levels, ways, bands) {
  const position = new Map(
    levels.flatMap((level) =>
      level.map((cell, i) => /** @type {const} */ ([cell, i])),
    ),
  );
  for (const { between, pieces } of ways) {
    if (between.length === 0) continue;
    const band = bands.find(({ key }) => key === cells[between[0]].lane);
    const free = between.map((cell) => {
      const level = levels[cells[cell].rank];
      const at = position.get(cell) ?? 0;
      const before = cells[level[at - 1]];
      const next = cells[level[at + 1]];
      return {
        low: Math.max(
          band ? band.low : Number.NEGATIVE_INFINITY,
          before ? before.at + before.size + NODE_GAP / 2 : 0,
        ),
        high: Math.min(
          band ? band.high : Number.POSITIVE_INFINITY,
          next ? next.at - NODE_GAP / 2 : Number.POSITIVE_INFINITY,
        ),
      };
    });
    const low = Math.max(...free.map((each) => each.low));
    const high = Math.min(...free.map((each) => each.high));
    if (low > high) continue;
    const own = between.map((cell) => cells[cell].at);
    const at = [
      portOf(cells[pieces[pieces.length - 1].to], pieces[0].isBack),
      portOf(cells[pieces[0].from], pieces[0].isBack),
    ].find((each) => each >= low && each <= high);
    const mean = own.reduce((sum, each) => sum + each, 0) / own.length;
    for (const cell of between)
      cells[cell].at = at ?? Math.min(high, Math.max(low, mean));
  }
}

/**
 * Where each line turns. Lines from one node turn together, and so do those of
 * nodes that lead to the same. Others have a place of their own, or a line
 * would seem to lead where it doesn't.
 *
 * @param {ReadonlyArray<Cell>} cells
 * @param {ReadonlyArray<Piece>} pieces
 * @param {number} count Of the ranks.
 * @param {number} along The size of a node along the ranks.
 * @param {number} least Between two ranks.
 */
function turnLines(cells, pieces, count, along, least) {
  /** @type {Piece[][]} */
  const byRank = Array.from({ length: count }, () => []);
  for (const piece of pieces) byRank[cells[piece.from].rank].push(piece);
  /** @type {Map<Piece, number>} */
  const turns = new Map();
  const starts = [0];
  byRank.forEach((own, rank) => {
    const { bundles, bundleOf } = bundlePieces(cells, own);
    const channels = Math.max(1, ...bundles.map(({ channel }) => channel + 1));
    const gap = Math.max(least, 2 * TO_RANK + (channels - 1) * TO_LINE);
    const end = starts[rank] + along;
    const first = end + (gap - (channels - 1) * TO_LINE) / 2;
    for (const [piece, { channel }] of bundleOf)
      turns.set(piece, first + channel * TO_LINE);
    starts.push(end + gap);
  });
  return { starts, turns };
}

/**
 * @param {ReadonlyArray<Cell>} cells
 * @param {ReadonlyArray<Piece>} pieces Between the same two ranks.
 */
function bundlePieces(cells, pieces) {
  /** @type {Map<string, Piece[]>} */
  const bySource = new Map();
  for (const piece of pieces) {
    const key = `${piece.isBack} ${piece.from}`;
    bySource.set(key, [...(bySource.get(key) ?? []), piece]);
  }
  /** @type {Map<string, Piece[]>} */
  const byTargets = new Map();
  for (const own of bySource.values()) {
    const targets = own.map(({ to }) => to).sort((a, b) => a - b);
    const key = `${own[0].isBack} ${targets.join(" ")}`;
    byTargets.set(key, [...(byTargets.get(key) ?? []), ...own]);
  }
  /** @type {Map<Piece, Bundle>} */
  const bundleOf = new Map();
  /** @type {Bundle[]} */
  const bundles = [];
  for (const own of byTargets.values()) {
    const { isBack } = own[0];
    const at = (/** @type {number} */ cell) =>
      round(portOf(cells[cell], isBack));
    const sources = new Set(own.map(({ from }) => at(from)));
    const targets = new Set(own.map(({ to }) => at(to)));
    const all = [...sources, ...targets];
    const [low, high] = [Math.min(...all), Math.max(...all)];
    if (high - low < 1) continue;
    const bundle = { sources, targets, low, high, channel: 0 };
    for (const piece of own) bundleOf.set(piece, bundle);
    insertBundle(bundles, bundle);
  }
  bundles.forEach((bundle, i) => {
    const beside = bundles
      .slice(0, i)
      .filter(({ low, high }) => low <= bundle.high && high >= bundle.low);
    bundle.channel = Math.max(0, ...beside.map(({ channel }) => channel + 1));
  });
  return { bundles, bundleOf };
}

/**
 * Put a bundle where it crosses the others the least.
 *
 * @param {Bundle[]} bundles
 * @param {Bundle} bundle
 */
function insertBundle(bundles, bundle) {
  let cost = bundles.reduce((sum, other) => sum + costOf(bundle, other), 0);
  let least = cost;
  let place = 0;
  bundles.forEach((other, i) => {
    cost += costOf(other, bundle) - costOf(bundle, other);
    if (cost < least) {
      least = cost;
      place = i + 1;
    }
  });
  bundles.splice(place, 0, bundle);
}

/**
 * How bad it is when one bundle turns before another. Lines that cross can be
 * told apart, but not lines on top of each other.
 *
 * @param {Bundle} first
 * @param {Bundle} second
 */
function costOf(first, second) {
  let cost = 0;
  for (const at of second.sources) {
    if (first.targets.has(at)) cost += 100;
    if (at > first.low && at < first.high) cost += 1;
  }
  for (const at of first.targets)
    if (at > second.low && at < second.high) cost += 1;
  return cost;
}

/**
 * Leave out points in the middle of a straight line.
 * @param {ReadonlyArray<{ x: number; y: number }>} points
 */
function dropStraight(points) {
  return points.filter((point, i) => {
    const [before, next] = [points[i - 1], points[i + 1]];
    if (!before || !next) return true;
    return !(
      (before.x === point.x && point.x === next.x) ||
      (before.y === point.y && point.y === next.y)
    );
  });
}
