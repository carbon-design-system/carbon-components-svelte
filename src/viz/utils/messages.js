// @ts-check

/** The pixels a text needs beside its line. */
const ROOM = 192;

/** Work between two messages still shows, in rows. */
const SHORTEST = 0.25;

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
}) {
  const columns = new Map(participants.map(({ id }, i) => [id, i]));
  const pct = (/** @type {number} */ column) =>
    ((column + 0.5) / participants.length) * 100;

  const rows = messages.flatMap((message) => {
    const from = columns.get(message.from);
    const to = columns.get(message.to);
    if (from === undefined || to === undefined) return [];
    const left = Math.min(from, to);
    const right = Math.max(from, to);
    return [
      {
        message,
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
  const end = rows.length + (now === undefined ? 0 : 0.5);

  /**
   * The middle of the message of that moment, or between two rows.
   * @param {number} time
   * @param {string | number} id
   * @param {boolean} last
   */
  function rowAt(time, id, last) {
    const same = rows.flatMap(({ message }, i) =>
      times[i] === time && (message.from === id || message.to === id)
        ? [i + 0.5]
        : [],
    );
    if (same.length > 0) return last ? same[same.length - 1] : same[0];
    return times.filter((at) => at <= time).length;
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
      ...rows.flatMap(({ message }, i) =>
        message.from === id || message.to === id ? [i] : [],
      ),
      ...works.filter((bar) => bar.id === id).map((bar) => bar.top),
    ];
    if (starts.length === 0) return [];
    const top = Math.min(...starts);
    return [{ key: String(id), pct: pct(column), top, length: end - top }];
  });

  const waits = rows.flatMap(({ message, toPct }, i) =>
    message.open
      ? [
          {
            key: String(message.id),
            pct: toPct,
            top: i + 0.5,
            length: end - i - 0.5,
          },
        ]
      : [],
  );

  return { rows, end, lives, works, waits };
}
