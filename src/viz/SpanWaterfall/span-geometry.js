// @ts-check
import { getNumberFormatter } from "../../utils/intl-formatter-cache.js";
import { formatDuration } from "../utils/format-compact.js";
import { pinnedColor } from "../utils/page-colors.js";
import { ticks } from "../utils/ticks.js";
import { timeTickFormat, timeTicks } from "../utils/time-ticks.js";
import { categoricalColors } from "../utils/tokens.js";

/** The error color says what happened, whatever the group. */
const FAILED_COLOR = "var(--cds-viz-error)";

/** Times of day are long labels: this many never touch. */
const MAX_TIME_TICKS = 4;

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Steps that a clock counts in, from a second to a day. */
const CLOCK_STEPS = [
  ...[1, 2, 5, 10, 15, 30].map((count) => count * SECOND),
  ...[1, 2, 5, 10, 15, 30].map((count) => count * MINUTE),
  ...[1, 2, 3, 6, 12, 24].map((count) => count * HOUR),
];

/**
 * @template T
 * @typedef {{ id: string | number; key: string; datum: T; index: number; above: Node<T> | null; children: Node<T>[]; depth: number }} Node
 */

/**
 * @param {import("./span-geometry.d.ts").TimeLike | undefined} value
 * @returns {number}
 */
export function toTime(value) {
  if (value === undefined) return Number.NaN;
  return typeof value === "number" ? value : new Date(value).getTime();
}

/**
 * @param {number} from
 * @param {import("./span-geometry.d.ts").TimeLike | undefined} end
 * @param {number | undefined} duration
 */
function endOf(from, end, duration) {
  const to =
    end === undefined ? from + Math.max(Number(duration), 0) : toTime(end);
  return Math.max(from, to);
}

/**
 * Nodes depth first, without recursion, so a deep trace can't overflow the
 * stack. A repeated id keeps its first row.
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {import("./span-geometry.d.ts").SpanOptions<T>} options
 * @returns {Node<T>[]}
 */
function listNodes(rows, { id, parent }) {
  /** @type {Map<string, Node<T>>} */
  const byKey = new Map();
  rows.forEach((datum, index) => {
    const own = id(datum, index);
    const key = String(own);
    if (byKey.has(key)) return;
    byKey.set(key, {
      id: own,
      key,
      datum,
      index,
      above: null,
      children: [],
      depth: 0,
    });
  });
  for (const node of byKey.values()) {
    const above = byKey.get(String(parent(node.datum, node.index) ?? ""));
    if (above === undefined || above === node) continue;
    node.above = above;
    above.children.push(node);
  }

  /** @type {Set<Node<T>>} */
  const ordered = new Set();
  /** @param {Node<T>} top */
  function walk(top) {
    const stack = [top];
    for (let node = stack.pop(); node; node = stack.pop()) {
      node.depth = node.above ? node.above.depth + 1 : 0;
      ordered.add(node);
      for (let i = node.children.length - 1; i >= 0; i--) {
        stack.push(node.children[i]);
      }
    }
  }
  for (const node of byKey.values()) {
    if (node.above === null) walk(node);
  }
  // What no root leads to is a cycle: cut it at its first span.
  for (const node of byKey.values()) {
    if (ordered.has(node) || node.above === null) continue;
    node.above.children = node.above.children.filter((child) => child !== node);
    node.above = null;
    walk(node);
  }
  return [...ordered];
}

/**
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {import("./span-geometry.d.ts").SpanOptions<T>} options
 * @returns {import("./span-geometry.d.ts").SpanTree<T>}
 */
export function buildSpans(rows, options) {
  const { start, duration, end, parts, label, group, failed } = options;
  const closed = new Set((options.collapsed ?? []).map(String));

  const timed = listNodes(rows, options).flatMap((node) => {
    const { datum, index } = node;
    const own = String(group?.(datum, index) ?? "");
    const pieces = (parts?.(datum, index) ?? [])
      .map((part) => {
        const from = toTime(part.start);
        return {
          from,
          to: endOf(from, part.end, part.duration),
          group: part.group ?? own,
          failed: part.failed === true,
        };
      })
      .filter(({ to }) => Number.isFinite(to));
    const given = toTime(start(datum, index));
    let from = given;
    let to = endOf(given, end?.(datum, index), duration?.(datum, index));
    if (!Number.isFinite(to) && pieces.length > 0) {
      from = Math.min(...pieces.map((piece) => piece.from));
      to = Math.max(...pieces.map((piece) => piece.to));
    }
    return Number.isFinite(to) ? [{ node, from, to, group: own, pieces }] : [];
  });
  const timeOf = new Map(timed.map((entry) => [entry.node, entry]));

  /** @type {[number, number]} */
  let domain = [0, 1];
  if (options.domain) {
    domain = [toTime(options.domain[0]), toTime(options.domain[1])];
  } else if (timed.length > 0) {
    domain = [
      timed.reduce((low, { from }) => Math.min(low, from), Infinity),
      timed.reduce((high, { to }) => Math.max(high, to), -Infinity),
    ];
  }
  const length = Math.max(domain[1] - domain[0], 1);

  /** @type {Set<Node<T>>} */
  const critical = new Set();
  for (const { node } of timed) {
    // Parents come first, so theirs is settled by now.
    if (node.above !== null && !critical.has(node.above)) continue;
    const last = (node.above?.children ?? [node]).reduce((a, b) =>
      (timeOf.get(b)?.to ?? -Infinity) > (timeOf.get(a)?.to ?? -Infinity)
        ? b
        : a,
    );
    if (last === node) critical.add(node);
  }

  const keys = [
    ...new Set(
      timed.flatMap((entry) =>
        entry.pieces.length > 0
          ? entry.pieces.map((piece) => piece.group)
          : [entry.group],
      ),
    ),
  ].filter(Boolean);
  const assigned = categoricalColors(keys.length, options.palette);
  const colors = new Map(
    keys.map((key, i) => [
      key,
      pinnedColor(options.groups ?? {}, key, assigned[i]),
    ]),
  );

  /**
   * @param {number} from
   * @param {number} to
   */
  function place(from, to) {
    if (to < domain[0] || from > domain[1]) return null;
    const left = Math.max(from, domain[0]);
    return {
      startPct: ((left - domain[0]) / length) * 100,
      widthPct: ((Math.min(to, domain[1]) - left) / length) * 100,
    };
  }

  /** @type {Set<Node<T>>} */
  const folded = new Set();
  /** @type {import("./span-geometry.d.ts").SpanRow<T>[]} */
  const out = [];
  for (const entry of timed) {
    const { node, from, to, pieces } = entry;
    const { above, datum, index } = node;
    if (above && (closed.has(above.key) || folded.has(above))) {
      folded.add(node);
      continue;
    }
    const lost = failed?.(datum, index) === true;
    const parted = pieces.length > 0;
    const whole = { from, to, group: entry.group, failed: lost };
    out.push({
      key: node.key,
      span: {
        id: node.id,
        parent: above?.id ?? null,
        depth: node.depth,
        label: String(label?.(datum, index) ?? node.id),
        group: entry.group,
        from,
        to,
        duration: to - from,
        offset: from - domain[0],
        failed: lost,
        critical: critical.has(node),
        datum,
        index,
      },
      branch: node.children.length > 0,
      collapsed: closed.has(node.key),
      extent: place(from, to),
      parted,
      bars: (parted ? pieces : [whole]).flatMap((piece) => {
        const box = place(piece.from, piece.to);
        return box === null
          ? []
          : [
              {
                group: piece.group,
                duration: piece.to - piece.from,
                failed: piece.failed,
                color: piece.failed ? FAILED_COLOR : colors.get(piece.group),
                ...box,
              },
            ];
      }),
    });
  }

  return {
    domain,
    groups: keys.map((key) => ({ key, color: colors.get(key) })),
    ticks: axisTicks(domain, length, options),
    rows: out,
  };
}

/**
 * @param {[number, number]} domain
 * @param {number} length
 * @param {{ absolute?: boolean; utc?: boolean; locale?: string }} options
 */
function axisTicks([from, to], length, { absolute, utc, locale }) {
  if (absolute) {
    const { interval, values } = timeTicks(from, to, MAX_TIME_TICKS, { utc });
    const write = timeTickFormat(interval, locale, { utc });
    const inside = values.filter((value) => value >= from && value <= to);
    const every = Math.ceil(inside.length / MAX_TIME_TICKS);
    // A trace shorter than the finest tick falls back to offsets.
    if (inside.length > 1) {
      return inside
        .filter((_, i) => i % every === 0)
        .map((value) => ({
          value,
          pct: ((value - from) / length) * 100,
          label: write(value),
        }));
    }
  }
  return offsetTicks(to - from, 5).map((offset) => ({
    value: from + offset,
    pct: (offset / length) * 100,
    label:
      offset === 0
        ? getNumberFormatter(locale).format(0)
        : formatDuration(offset, { locale }),
  }));
}

/**
 * About `count` offsets from 0 to `span`, on whole units of time. Under a
 * second and over a day, the decimal steps of `ticks` do.
 * @param {number} span
 * @param {number} count
 * @returns {number[]}
 */
function offsetTicks(span, count) {
  const wanted = span / count;
  if (wanted > DAY) return ticks(0, span / DAY, count).map((day) => day * DAY);
  if (wanted <= SECOND / Math.SQRT2) return ticks(0, span, count);

  const away = (/** @type {number} */ step) =>
    Math.abs(Math.log(step / wanted));
  const step = CLOCK_STEPS.reduce((a, b) => (away(b) < away(a) ? b : a));
  return Array.from(
    { length: Math.floor(span / step) + 1 },
    (_, i) => i * step,
  );
}
