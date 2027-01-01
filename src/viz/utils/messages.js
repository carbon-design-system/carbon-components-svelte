// @ts-check

/** The pixels a text needs beside its line. */
const ROOM = 192;

/** Work between two messages still shows, in rows. */
const SHORTEST = 0.25;

/** The height of a silence, in rows. */
export const GAP_ROWS = 1.75;

/**
 * @param {number} left
 * @param {number} right
 * @param {number} count
 * @param {number} room
 * @returns {import("./messages.d.ts").SequenceRow["side"]}
 */
function pickSide(left, right, count, room) {
  const before = left + 0.5;
  const after = count - right - 0.5;
  if (after >= room) return "after";
  if (before >= room) return "before";
  if (right - left > Math.max(before, after)) return "over";
  return after >= before ? "after" : "before";
}

/**
 * Cut a line where it runs through a silence.
 * @param {number} top
 * @param {number} end
 * @param {ReadonlyArray<{ top: number }>} gaps
 */
function cutAtGaps(top, end, gaps) {
  const parts = [];
  let at = top;
  for (const gap of gaps) {
    const stop = gap.top + GAP_ROWS;
    if (stop <= at) continue;
    if (gap.top > at) parts.push({ top: at, length: gap.top - at });
    const start = Math.max(at, gap.top);
    parts.push({ top: start, length: stop - start, silent: true });
    at = stop;
  }
  return [...parts, { top: at, length: end - at }];
}

/**
 * @template {import("./messages.d.ts").SequenceMessage} Message
 * @param {Parameters<typeof import("./messages.d.ts").layoutMessages<Message>>[0]} input
 * @returns {import("./messages.d.ts").SequenceLayout<Message>}
 */
export function layoutMessages({
  participants,
  messages,
  work = [],
  now,
  minColumnWidth = 128,
  gapAfter = Number.POSITIVE_INFINITY,
}) {
  const columns = new Map(participants.map(({ id }, i) => [id, i]));
  const pct = (/** @type {number} */ column) =>
    ((column + 0.5) / participants.length) * 100;

  let height = 0;
  /** @type {number | undefined} */
  let prevTime;

  const rows = messages.flatMap((message) => {
    const from = columns.get(message.from);
    const to = columns.get(message.to);
    if (from === undefined || to === undefined) return [];
    const left = Math.min(from, to);
    const right = Math.max(from, to);
    const time = Number(message.at);
    const silence = prevTime === undefined ? 0 : time - prevTime;
    const isLate = silence > gapAfter;
    const top = height + (isLate ? GAP_ROWS : 0);
    height = top + 1;
    prevTime = time;
    return [
      {
        message,
        top,
        silence: isLate ? silence : undefined,
        from: participants[from],
        to: participants[to],
        fromPct: pct(from),
        toPct: pct(to),
        startPct: pct(left),
        endPct: pct(right),
        backward: to < from,
        side: pickSide(left, right, participants.length, ROOM / minColumnWidth),
      },
    ];
  });
  const times = rows.map(({ message }) => Number(message.at));
  const end = height + (now === undefined ? 0 : 0.5);

  const gaps = rows.flatMap(({ message, top, silence }) =>
    silence === undefined
      ? []
      : [{ key: String(message.id), top: top - GAP_ROWS, silence }],
  );

  /**
   * The middle of the message of that moment, or between two rows.
   * @param {number} time
   * @param {string | number} id
   * @param {boolean} last
   */
  function rowAt(time, id, last) {
    const same = rows.flatMap(({ message }, i) =>
      times[i] === time && (message.from === id || message.to === id)
        ? [rows[i].top + 0.5]
        : [],
    );
    if (same.length > 0) return last ? same[same.length - 1] : same[0];
    const next = times.filter((at) => at <= time).length;
    if (next === 0) return 0;
    if (next === rows.length) return height;
    const before = rows[next - 1].top + 1;
    const gap = rows[next].top - before;
    if (gap === 0) return before;
    const part = (time - times[next - 1]) / (times[next] - times[next - 1]);
    return before + gap * Math.max(0, Math.min(1, part));
  }

  const works = work.flatMap(({ participant: id, start, end: stop }, i) => {
    const column = columns.get(id);
    if (column === undefined) return [];
    const from = rowAt(Number(start), id, false);
    const isOpen =
      stop === undefined || (now !== undefined && Number(stop) >= Number(now));
    const to = isOpen ? end : rowAt(Number(stop), id, true);
    const length = Math.max(to - from, SHORTEST);
    const top = Math.max(0, Math.min(from, end - length));
    const { color } = participants[column];
    return [{ key: `${id} ${i}`, id, pct: pct(column), top, length, color }];
  });

  const lives = participants.flatMap(({ id }, column) => {
    const starts = [
      ...rows.flatMap(({ message, top }) =>
        message.from === id || message.to === id ? [top] : [],
      ),
      ...works.filter((bar) => bar.id === id).map((bar) => bar.top),
    ];
    if (starts.length === 0) return [];
    return cutAtGaps(Math.min(...starts), end, gaps).map((part, i) => ({
      key: `${i} ${id}`,
      pct: pct(column),
      ...part,
    }));
  });

  const waits = rows.flatMap(({ message, toPct, top }) =>
    message.open
      ? [
          {
            key: String(message.id),
            pct: toPct,
            top: top + 0.5,
            length: end - top - 0.5,
          },
        ]
      : [],
  );

  return { rows, end, gaps, lives, works, waits };
}
