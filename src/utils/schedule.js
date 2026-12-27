// @ts-check
// Time as pieces: the spans lie next to each other, what is between two has
// no width, and a closed one is a strip of a fixed width. Open time shares
// the rest, so a place is a percentage plus a number of strips, and needs no
// measured width.

/** The width of a closed span, in pixels. */
export const STRIP_WIDTH = 16;

/**
 * @typedef {import("./schedule.js").SchedulePieces} SchedulePieces
 * @typedef {import("./schedule.js").ScheduleBlock} ScheduleBlock
 * @typedef {import("./schedule.js").SchedulePlace} SchedulePlace
 */

/**
 * @param {ReadonlyArray<{ from: number; to: number; closed?: boolean }>} spans
 * @returns {SchedulePieces}
 */
export function toPieces(spans) {
  let open = 0;
  let strips = 0;
  const pieces = spans
    .filter(({ from, to }) => to > from)
    .sort((a, b) => a.from - b.from)
    .map(({ from, to, closed = false }) => {
      const piece = { from, to, closed, open, strips };
      if (closed) strips += 1;
      else open += to - from;
      return piece;
    });
  return { pieces, open, strips };
}

/**
 * The open time from the start of the plan to `time`. Time outside the plan
 * counts as open, so a block that sticks out keeps its length.
 * @param {SchedulePieces} plan
 * @param {number} time
 */
export function openAt({ pieces, open }, time) {
  if (pieces.length === 0) return 0;
  const first = pieces[0];
  const last = pieces[pieces.length - 1];
  if (time < first.from) return time - first.from;
  if (time > last.to) return open + time - last.to;
  let at = 0;
  for (const piece of pieces) {
    if (time < piece.from) break;
    at = piece.closed
      ? piece.open
      : piece.open + Math.min(time, piece.to) - piece.from;
  }
  return at;
}

/**
 * The time after so much open time. Where a break lies there, a start comes
 * after it and an end before it.
 * @param {SchedulePieces} plan
 * @param {number} at
 * @param {"start" | "end"} [edge]
 */
export function timeAt({ pieces, open }, at, edge = "start") {
  const parts = pieces.filter((piece) => !piece.closed);
  if (parts.length === 0) return pieces[0]?.from ?? 0;
  if (at < 0) return pieces[0].from + at;
  const last = pieces[pieces.length - 1];
  if (at > open) return last.to + at - open;
  for (const { from, to, open: before } of parts) {
    const end = before + to - from;
    if (at < end || (at === end && (edge === "end" || end === open))) {
      return from + at - before;
    }
  }
  return last.to;
}

/**
 * The end of a block that starts at `from` and takes `length` of open time.
 * @param {SchedulePieces} plan
 * @param {number} from
 * @param {number} length
 */
export function endAfter(plan, from, length) {
  return timeAt(plan, openAt(plan, from) + length, "end");
}

/**
 * Where a time is on the axis: a share of the open width, and strips before.
 * @param {SchedulePieces} plan
 * @param {number} time
 */
function positionOf({ pieces, open, strips }, time) {
  let before = 0;
  for (const piece of pieces) {
    if (piece.closed && time > piece.from) {
      before += Math.min(1, (time - piece.from) / (piece.to - piece.from));
    }
  }
  const at = Math.max(
    0,
    Math.min(open, openAt({ pieces, open, strips }, time)),
  );
  return { share: open > 0 ? at / open : 0, before };
}

/**
 * The CSS length from the start of the axis to `time`.
 * @param {SchedulePieces} plan
 * @param {number} time
 */
export function lengthTo(plan, time) {
  const { share, before } = positionOf(plan, time);
  const pixels = (before - share * plan.strips) * STRIP_WIDTH;
  const percent = `${+(share * 100).toFixed(4)}%`;
  return pixels === 0 ? percent : `calc(${percent} + ${+pixels.toFixed(3)}px)`;
}

/**
 * The CSS length between two times.
 * @param {SchedulePieces} plan
 * @param {number} from
 * @param {number} to
 */
export function lengthBetween(plan, from, to) {
  const start = positionOf(plan, from);
  const end = positionOf(plan, to);
  const share = end.share - start.share;
  const pixels =
    (end.before - start.before - share * plan.strips) * STRIP_WIDTH;
  const percent = `${+(share * 100).toFixed(4)}%`;
  return pixels === 0 ? percent : `calc(${percent} + ${+pixels.toFixed(3)}px)`;
}

/**
 * The pixels from the start of the axis to `time`.
 * @param {SchedulePieces} plan
 * @param {number} time
 * @param {number} width
 */
export function pixelsTo(plan, time, width) {
  const { share, before } = positionOf(plan, time);
  return share * (width - plan.strips * STRIP_WIDTH) + before * STRIP_WIDTH;
}

/**
 * @param {SchedulePieces} plan
 * @param {number} width
 */
function timePerPixel({ open, strips }, width) {
  return open / Math.max(1, width - strips * STRIP_WIDTH);
}

/**
 * The pixels of a block that lie before the start of the axis.
 * @param {SchedulePieces} plan
 * @param {number} from
 * @param {number} width
 */
export function pixelsBefore(plan, from, width) {
  return Math.max(0, -openAt(plan, from)) / timePerPixel(plan, width);
}

/**
 * The time at a point of the axis. On a strip it's the end of the break.
 * @param {SchedulePieces} plan
 * @param {number} x
 * @param {number} width
 */
export function timeAtPixel(plan, x, width) {
  const { pieces } = plan;
  const perPixel = timePerPixel(plan, width);
  if (x < 0) return timeAt(plan, x * perPixel);
  for (const piece of pieces) {
    const start = piece.open / perPixel + piece.strips * STRIP_WIDTH;
    const size = piece.closed
      ? STRIP_WIDTH
      : (piece.to - piece.from) / perPixel;
    if (x < start + size) {
      if (piece.closed) return piece.to;
      return piece.from + Math.max(0, x - start) * perPixel;
    }
  }
  return pieces[pieces.length - 1]?.to ?? 0;
}

const TICK_STEPS = [5, 10, 15, 30, 60, 120, 180, 240, 360, 720, 1440];
const MAX_TICKS = 12;

/**
 * The starts of the open spans, or with one span its hours.
 * @param {SchedulePieces} plan
 * @returns {number[]}
 */
export function planTicks({ pieces }) {
  const parts = pieces.filter((piece) => !piece.closed);
  if (parts.length !== 1) return parts.map(({ from }) => from);
  const [{ from, to }] = parts;
  const step =
    TICK_STEPS.find((size) => (to - from) / size <= MAX_TICKS) ??
    Math.ceil((to - from) / MAX_TICKS);
  const ticks = [];
  for (let at = Math.ceil(from / step) * step; at < to; at += step) {
    ticks.push(at);
  }
  return ticks;
}

/**
 * Where a held block lands. Inside a block that can make room it goes to
 * the start of that block; past it, and past one that can't, when it moves
 * on. `null` when there is no such place.
 *
 * @param {object} move
 * @param {SchedulePieces} move.plan
 * @param {ReadonlyArray<ScheduleBlock>} move.others - The other blocks of the row
 * @param {number} move.from - The start to try
 * @param {number} move.length - The open time that the block takes
 * @param {-1 | 0 | 1} [move.direction]
 * @param {number} [move.gap]
 * @param {number} [move.grid] - A start is a multiple of it, unless it's beside a block
 * @param {(time: number) => number} [move.snap]
 * @param {number} [move.home] - Where it was taken, which may stick out of the plan
 * @returns {number | null}
 */
export function findPlace({
  plan,
  others,
  from,
  length,
  direction = 0,
  gap = 0,
  grid = 0,
  snap = (time) => time,
  home,
}) {
  const homeAt = home === undefined ? 0 : openAt(plan, home);
  const first = Math.min(0, homeAt);
  const last = Math.max(0, plan.open - length, homeAt);
  const blocks = others
    .map((block) => ({
      from: openAt(plan, block.from),
      to: openAt(plan, block.to),
      movable: block.movable === true,
    }))
    .sort((a, b) => a.from - b.from);
  /** @param {number} at */
  const isOutside = (at) => at < first || at > last;
  /** @param {number} at */
  const snapAt = (at) => openAt(plan, snap(timeAt(plan, at)));
  /** @param {number} at */
  const blockAt = (at) =>
    blocks.find((block) =>
      block.movable
        ? block.from < at && at < block.to + gap
        : at < block.to + gap && at + length + gap > block.from,
    );

  /**
   * @param {number} start
   * @param {-1 | 0 | 1} way
   */
  function search(start, way) {
    let at = start;
    // Each turn passes a block or what `snap` rules out, so this ends.
    for (let turn = 0; turn <= 2 * blocks.length + 1; turn += 1) {
      if (isOutside(at)) return null;
      const block = blockAt(at);
      if (!block) {
        const snapped = snapAt(at);
        // Beside a block, rounding down would put it into that block.
        if (snapped <= at && at - snapped <= grid) return at;
        if (snapped < at || way < 0) return null;
        at = snapped;
      } else if (!block.movable) {
        at = way < 0 ? block.from - gap - length : block.to + gap;
      } else if (
        way > 0 ||
        (way === 0 &&
          (at >= block.to ||
            blockAt(block.from) ||
            snapAt(block.from) > block.from))
      ) {
        at = block.to + gap;
      } else {
        at = block.from;
      }
    }
    return null;
  }

  const time = grid > 0 ? Math.round(from / grid) * grid : from;
  const start = Math.max(first, Math.min(last, openAt(plan, snap(time))));
  let at = search(start, direction);
  if (direction === 0) {
    const fixed = blockAt(start);
    if (fixed && !fixed.movable) {
      const before = search(start, -1);
      if (
        before !== null &&
        (at === null || Math.abs(before - start) < Math.abs(at - start))
      ) {
        at = before;
      }
    }
  }
  return at === null ? null : timeAt(plan, at);
}

/**
 * One press of an arrow key: `step` on, or to the start of the next block
 * if that comes first.
 * @param {Parameters<typeof findPlace>[0] & { step: number }} move
 * @returns {number | null}
 */
export function stepPlace({ step, ...move }) {
  const { plan, others, from, direction = 1 } = move;
  const now = openAt(plan, from);
  const full = now + direction * step;
  let next = full;
  if (direction > 0) {
    for (const block of others) {
      const start = openAt(plan, block.from);
      if (block.movable && start > now && start < next) next = start;
    }
  }
  /** @param {Parameters<typeof findPlace>[0]} place */
  const find = (place) => {
    const at = findPlace(place);
    // A `snap` can send it back to where it is.
    return at !== null && (openAt(plan, at) - now) * direction > 0 ? at : null;
  };
  const beside =
    next === full ? null : find({ ...move, grid: 0, from: timeAt(plan, next) });
  return beside ?? find({ ...move, from: timeAt(plan, full) });
}

/**
 * The block an arrow key goes to: in time in the same row, or the nearest in
 * time in the next row that has one.
 * @param {ReadonlyArray<ScheduleBlock & { row: number }>} blocks - `row` is its index
 * @param {number} index
 * @param {string} key - As a left-to-right page reads it
 * @returns {number}
 */
export function nextBlock(blocks, index, key) {
  const current = blocks[index];
  if (!current) return blocks.length > 0 ? 0 : -1;
  const order = blocks.map((block, at) => ({ block, at }));
  const row = order
    .filter(({ block }) => block.row === current.row)
    .sort((a, b) => a.block.from - b.block.from);
  const place = row.findIndex(({ at }) => at === index);
  switch (key) {
    case "ArrowRight":
      return row[place + 1]?.at ?? index;
    case "ArrowLeft":
      return row[place - 1]?.at ?? index;
    case "Home":
      return row[0].at;
    case "End":
      return row[row.length - 1].at;
    case "ArrowDown":
    case "ArrowUp": {
      const way = key === "ArrowDown" ? 1 : -1;
      const middle = (current.from + current.to) / 2;
      const [nearest] = order
        .filter(({ block }) => (block.row - current.row) * way > 0)
        .sort(
          (a, b) =>
            (a.block.row - b.block.row) * way ||
            distance(a.block, middle) - distance(b.block, middle),
        );
      return nearest?.at ?? index;
    }
    default:
      return index;
  }
}

/**
 * @param {ScheduleBlock} block
 * @param {number} time
 */
function distance({ from, to }, time) {
  return Math.max(0, from - time, time - to);
}
