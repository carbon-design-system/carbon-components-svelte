// @ts-check

/** @typedef {import("./lanes.d.ts").ActivityEvent} ActivityEvent */
/** @typedef {import("./lanes.d.ts").LaneBar} LaneBar */
/** @typedef {import("./lanes.d.ts").LaneLink} LaneLink */

const LINE = 24;
const LINE_GAP = 4;
const LANE_PADDING = 8;
const BORDER = 1;
// The padding and border at both sides of the text, as in the styles.
const BAR_PADDING = 16;
// 2px at each side of a picture, as above and below, less the pixel that its
// measured width has for rounding.
const PICTURE_PADDING = 3;
const CHARACTER = 7.5;
const BAR_GAP = 4;
// Between the edge of the axis and the first bar, and before an effect.
const LEAD = 8;
// The most the axis grows to fit the text of the last bars.
const MAX_GROWTH = 1.5;
const MINUTE = 60_000;

/**
 * `NaN` for `null` too, which `Number` reads as 1970.
 * @param {Date | number | null | undefined} time
 */
const toTime = (time) => Number(time ?? Number.NaN);

/**
 * @param {ActivityEvent} event
 * @param {number | undefined} now
 */
function endOf(event, now) {
  const end = toTime(event.end);
  if (!Number.isNaN(end)) return end;
  const start = Number(event.start);
  return event.state === "open" && now !== undefined
    ? Math.max(start, now)
    : start;
}

/** @type {typeof import("./lanes.d.ts").getLaneLayout} */
export function getLaneLayout({
  lanes,
  events: allEvents,
  now: givenNow,
  domain,
  selectedId,
  width,
  textWidths = {},
  pictureIds = [],
}) {
  const now = givenNow === undefined ? undefined : Number(givenNow);
  const dated = allEvents.filter(({ start }) => !Number.isNaN(toTime(start)));
  /** @param {ActivityEvent} event */
  const textWidth = (event) => {
    const size = textWidths[event.id] ?? event.text.length * CHARACTER;
    return Math.min(
      width,
      pictureIds.includes(event.id)
        ? Math.max(LINE, size + PICTURE_PADDING)
        : size + BAR_PADDING,
    );
  };

  const [from, to] = domain
    ? [Number(domain[0]), Number(domain[1])]
    : fitDomain({ events: dated, now, width, textWidth });
  // One before or after a given `domain` would stand at its edge.
  const events = dated.filter(
    (event) => Number(event.start) <= to && endOf(event, now) >= from,
  );
  const inner = Math.max(1, width - LEAD);
  /** @param {Date | number} time */
  const map = (time) =>
    LEAD + ((Number(time) - from) / Math.max(1, to - from)) * inner;

  const selected = events.find((event) => event.id === selectedId);
  const moment = selected ? Number(selected.start) : Number.POSITIVE_INFINITY;

  /** @type {Map<string, LaneBar>} */
  const byId = new Map();
  let y = 0;
  const rows = lanes.map((lane) => {
    /** @type {number[]} */
    const ends = [];
    const bars = events
      .filter((event) => event.lane === lane.id)
      .sort((a, b) => Number(a.start) - Number(b.start))
      .map((event) => {
        const start = map(event.start);
        const size = Math.max(
          textWidth(event),
          Math.min(width, map(endOf(event, now))) - Math.max(0, start),
        );
        // The text stays inside, also where the bar starts near the end.
        const x = Math.max(0, Math.min(start, width - size));
        const free = ends.findIndex((end) => end + BAR_GAP <= x);
        const line = free === -1 ? ends.length : free;
        ends[line] = x + size;
        const bar = {
          event,
          x,
          width: size,
          y: y + LANE_PADDING + line * (LINE + LINE_GAP),
          later: Number(event.start) > moment,
        };
        byId.set(event.id, bar);
        return bar;
      });
    const lines = Math.max(1, ends.length);
    const height =
      2 * LANE_PADDING + lines * LINE + (lines - 1) * LINE_GAP + BORDER;
    const row = { lane, height, bars, y };
    y += height;
    return row;
  });

  return {
    domain: [from, to],
    height: y,
    lanes: rows,
    links: Array.from(byId.values()).flatMap((bar) => {
      const cause = byId.get(bar.event.because ?? "");
      return cause && cause !== bar ? [link(cause, bar)] : [];
    }),
    map,
  };
}

/**
 * @param {object} input
 * @param {ReadonlyArray<ActivityEvent>} input.events
 * @param {number | undefined} input.now
 * @param {number} input.width
 * @param {(event: ActivityEvent) => number} input.textWidth
 * @returns {[number, number]}
 */
function fitDomain({ events, now, width, textWidth }) {
  const starts = events.map((event) => Number(event.start));
  const ends = events.map((event) => endOf(event, now));
  if (now !== undefined) ends.push(now);
  const last = ends.reduce((a, b) => Math.max(a, b), ends[0] ?? MINUTE);
  const first = starts.reduce((a, b) => Math.min(a, b), last);
  const from = first === last ? last - MINUTE : first;
  const inner = Math.max(LEAD * 2, width - LEAD);
  // The line at `now` stays off the edge.
  const span = ((last - from) * inner) / (inner - LEAD);
  const fitting = events.reduce((most, event) => {
    const room = inner - textWidth(event) - LEAD;
    return room > 0
      ? Math.max(most, ((Number(event.start) - from) * inner) / room)
      : most;
  }, span);
  return [from, from + Math.min(fitting, span * MAX_GROWTH)];
}

/** @param {number} px */
function round(px) {
  return Math.round(px * 10) / 10;
}

/**
 * @param {LaneBar} cause
 * @param {LaneBar} effect
 * @returns {LaneLink}
 */
function link(cause, effect) {
  const { id } = effect.event;
  const middle = effect.y + LINE / 2;
  const end = round(effect.x);

  if (cause.y === effect.y) {
    const from = round(Math.min(cause.x + cause.width, effect.x));
    return { id, d: `M${from} ${middle}H${end}` };
  }
  const start = round(cause.x);
  // Out of the side of the cause where its effect starts too early for a
  // line from the edge below or above.
  if (effect.x - LEAD < cause.x) {
    const x = round(Math.max(0, effect.x - LEAD));
    return {
      id,
      d: `M${start} ${cause.y + LINE / 2}H${x}V${middle}H${end}`,
    };
  }
  const edge = effect.y > cause.y ? cause.y + LINE : cause.y;
  return { id, d: `M${start} ${edge}V${middle}H${end}` };
}
