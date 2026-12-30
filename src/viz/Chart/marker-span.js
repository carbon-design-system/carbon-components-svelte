// @ts-check
// Where a span of the x axis is on the plot, for `ChartMarker`.
import { fitLabel, labelWidth } from "./label-layout.js";

const GAP = 6;
/** From the edge of the plot to the baseline of a label in it. */
const BASELINE = 14;
/** In less, a cut label says nothing. */
const LEAST = 24;

/**
 * The span in pixels along the x axis. Slots, as bars have, are in it as a
 * whole. `null` when it is not on the plot.
 * @param {import("./model.d.ts").ChartScales} scales
 * @param {number} a
 * @param {number} b
 * @returns {import("./marker-span.d.ts").MarkerSpan | null}
 */
export function spanOf(scales, a, b) {
  const { x, plot, horizontal, kind, step = 0 } = scales;
  const [low, high] = horizontal ? [plot.y0, plot.y1] : [plot.x0, plot.x1];
  let from = Math.min(a, b);
  let to = Math.max(a, b);
  let before = false;
  let after = false;
  if (kind === "category") {
    const values = scales.bandValues ?? scales.categories.map((_, i) => i);
    before = from < values[0];
    after = to > values[values.length - 1];
    [from, to] = [
      values.findIndex((value) => value >= from),
      values.filter((value) => value <= to).length - 1,
    ];
    if (from === -1 || to < from) return null;
  }
  const start = x.map(from) - step / 2;
  const end = x.map(to) + step / 2;
  if (!(end >= low && start <= high)) return null;
  return {
    from,
    to,
    start: Math.max(start, low),
    end: Math.min(end, high),
    startsBefore: before || start < low - 0.5,
    endsAfter: after || end > high + 0.5,
  };
}

/**
 * The marks of a chart with one of them as it is now, or without it.
 * @template {{ key: object }} Mark
 * @param {ReadonlyArray<Mark>} list
 * @param {object} key
 * @param {Mark | undefined} mine
 * @returns {ReadonlyArray<Mark>}
 */
export function withMark(list, key, mine) {
  if (!mine) return list.filter((mark) => mark.key !== key);
  return list.some((mark) => mark.key === key)
    ? list.map((mark) => (mark.key === key ? mine : mark))
    : [...list, mine];
}

/**
 * Where the labels of the spans go: before their span, else after it, else in
 * it, and never in another span or over another label. One that fits nowhere
 * is cut.
 * @param {import("./model.d.ts").ChartScales} scales
 * @param {ReadonlyArray<import("./marker-span.d.ts").SpanLabel>} spans
 * @returns {Map<object, import("./marker-span.d.ts").PlacedSpanLabel>}
 */
export function placeSpanLabels({ plot, horizontal }, spans) {
  const [low, high] = horizontal ? [plot.y0, plot.y1] : [plot.x0, plot.x1];
  /** @type {Array<{ key: object | null; start: number; end: number }>} */
  const taken = [...spans];
  /** @type {ReturnType<typeof placeSpanLabels>} */
  const places = new Map();
  for (const { key, start, end, text } of spans) {
    if (!text) continue;
    const others = taken.filter((other) => other.key !== key);
    const room = horizontal ? BASELINE + GAP : labelWidth(text) + GAP;
    const outside = [start - room, end].find(
      (from) =>
        from >= low &&
        from + room <= high &&
        others.every(
          (other) => other.end <= from || other.start >= from + room,
        ),
    );
    const from = outside ?? start;
    // Up to the next span or label.
    const until = Math.min(
      high,
      ...others.flatMap((other) => (other.start > start ? [other.start] : [])),
    );
    const inside = until - start - GAP * 2;
    const isBefore = outside !== undefined && outside < start;
    const place = horizontal
      ? {
          x: plot.x1 - GAP,
          y: isBefore ? start - GAP : from + BASELINE,
          anchor: /** @type {const} */ ("end"),
          text: fitLabel(text, plot.x1 - plot.x0 - GAP * 2),
        }
      : {
          x: isBefore ? start - GAP : from + GAP,
          y: plot.y0 + BASELINE,
          anchor: isBefore
            ? /** @type {const} */ ("end")
            : /** @type {const} */ ("start"),
          text:
            outside === undefined
              ? inside < LEAST
                ? ""
                : fitLabel(text, inside)
              : text,
        };
    places.set(key, place);
    taken.push({
      key: null,
      start: from,
      end: horizontal ? from + room : from + labelWidth(place.text) + GAP,
    });
  }
  return places;
}
