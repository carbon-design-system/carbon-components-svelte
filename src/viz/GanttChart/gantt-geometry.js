// @ts-check
import { labelWidth } from "../Chart/label-layout.js";
import { groupBy } from "../utils/accessor.js";
import { axisTimeFormat, isMidnight, timeTicks } from "../utils/time-ticks.js";
import { toTime } from "../utils/time-value.js";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const BAR = 16;
/** How far a link goes on before it turns, and past the start of a bar. */
const TURN = 8;
const TICK_ROOM = 72;
const TICK_GAP = 8;

/**
 * Midnight some days after a moment. A day can have 23 or 25 hours.
 * @param {number} ms
 * @param {number} days
 * @param {boolean} [utc]
 */
function midnight(ms, days, utc) {
  const date = new Date(ms);
  if (utc) {
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCDate(date.getUTCDate() + days);
  } else {
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() + days);
  }
  return date.getTime();
}

/**
 * A diamond is over at its own moment, unless it is late.
 * @param {{ isPoint: boolean; state: string }} task
 */
function isMoment({ isPoint, state }) {
  return isPoint && state !== "late";
}

/**
 * Whether a task starts before the one it waits for is over. What is done has
 * nothing left to wait for, or to be waited for.
 * @param {import("./gantt-geometry.d.ts").Task<unknown>} task
 * @param {import("./gantt-geometry.d.ts").Task<unknown> | undefined} before
 */
function startsTooSoon(task, before) {
  if (!before || !task.hasDates) return false;
  if (task.state === "done" || before.state === "done") return false;
  return task.from < (isMoment(before) ? before.from : before.until);
}

/**
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {import("./gantt-geometry.d.ts").ReadTask<T>} read
 * @param {{ today?: number; domain?: readonly [Date | number | string, Date | number | string]; utc?: boolean }} [options]
 * @returns {import("./gantt-geometry.d.ts").Plan<T>}
 */
export function readPlan(rows, read, { today, domain, utc } = {}) {
  /** @param {{ from: number; to: number }} task */
  const isWholeDays = ({ from, to }) =>
    isMidnight(from, utc) && isMidnight(to, utc);
  const all = rows.map((row, index) => {
    const from = toTime(read.start(row, index), utc);
    const last = Math.max(from, toTime(read.end(row, index), utc));
    const to = isMidnight(last, utc) ? midnight(last, 1, utc) : last;
    const share = Number(read.progress?.(row, index) ?? 0);
    const progress = Math.max(0, Math.min(1, share || 0));
    // Without `progress` nobody knows what is done.
    const isLate =
      read.progress !== undefined &&
      today !== undefined &&
      progress < 1 &&
      to <= today;
    const id = String(read.id?.(row, index) ?? index);
    const waitsFor = read.dependsOn?.(row, index) ?? [];
    /** @type {import("./gantt-geometry.d.ts").Task<T>} */
    const task = {
      id,
      label: String(read.label?.(row, index) ?? id),
      group: String(read.group?.(row, index) ?? ""),
      hasDates: !Number.isNaN(last),
      from,
      to,
      last,
      until: isLate ? today : to,
      isPoint: last === from,
      duration: isWholeDays({ from, to })
        ? Math.round((to - from) / DAY) * DAY
        : to - from,
      progress: read.progress ? progress : null,
      state: isLate
        ? "late"
        : progress === 1
          ? "done"
          : progress > 0
            ? "running"
            : "planned",
      daysLate: isLate
        ? Math.round((midnight(today, 0, utc) - midnight(last, 0, utc)) / DAY)
        : 0,
      waitsFor: [...new Set([waitsFor].flat().map(String))],
      tooSoon: [],
      datum: row,
      index,
    };
    return task;
  });
  const byId = new Map(all.map((task) => [task.id, task]));
  for (const task of all) {
    task.waitsFor = task.waitsFor.filter(
      (each) => byId.has(each) && each !== task.id,
    );
    task.tooSoon = task.waitsFor.filter((each) =>
      startsTooSoon(task, byId.get(each)),
    );
  }
  const groups = [...groupBy(all, (task) => task.group)].map(
    ([key, tasks]) => ({ key, tasks }),
  );
  const dated = all.filter((task) => task.hasDates);
  const first = Math.min(...dated.map((task) => task.from));
  const end = Math.max(...dated.map((task) => task.until));
  const isShort = end - first < 2 * DAY && !dated.every(isWholeDays);
  const [from, to] = domain
    ? domain.map((each) => toTime(each, utc))
    : dated.length === 0
      ? [0, DAY]
      : isShort
        ? [Math.floor(first / HOUR) * HOUR, Math.ceil(end / HOUR) * HOUR]
        : [
            midnight(first, 0, utc),
            isMidnight(end, utc) ? end : midnight(end, 1, utc),
          ];
  return {
    groups,
    tasks: groups.flatMap((group) => group.tasks),
    domain: [from, Math.max(to, from + 1)],
  };
}

/**
 * @template T
 * @param {import("./gantt-geometry.d.ts").Plan<T>} plan
 * @param {import("./gantt-geometry.d.ts").PlanSizes} sizes
 */
export function placePlan({ groups, domain }, sizes) {
  const { width, rowHeight, groupHeight, barTop } = sizes;
  /** @param {number} ms */
  const share = (ms) =>
    100 *
    Math.max(0, Math.min(1, (ms - domain[0]) / (domain[1] - domain[0]) || 0));
  let y = 0;
  const tasks = groups.flatMap((group) => {
    if (group.key) y += groupHeight;
    return group.tasks.map((task) => {
      // A diamond has its middle at the middle of its day.
      const middle = task.from + task.duration / 2;
      const [from, to] = task.isPoint ? [middle, middle] : [task.from, task.to];
      const placed = {
        ...task,
        y,
        left: share(from),
        right: share(to),
        over: share(task.state === "late" ? task.until : to),
        // A diamond has a middle, and not a length that ends at an edge.
        isOut:
          !task.hasDates ||
          (task.isPoint
            ? task.until < domain[0] || middle > domain[1]
            : task.until <= domain[0] || from >= domain[1]),
      };
      y += rowHeight;
      return placed;
    });
  });

  const byId = new Map(tasks.map((task) => [task.id, task]));
  /** @param {number} at */
  const px = (at) => Math.round((at / 100) * width);
  const links = tasks.flatMap((task) =>
    task.waitsFor.flatMap((id) => {
      const before = byId.get(id);
      if (!before || before.isOut || task.isOut) return [];
      const isDown = task.y > before.y;
      const x0 = px(before.over) + (isMoment(before) ? BAR / 2 : 0);
      const y0 = before.y + barTop + BAR / 2;
      const into = Math.min(TURN, (px(task.right) - px(task.left)) / 2);
      const x1 = px(task.left) + (task.isPoint ? 0 : into);
      const edge = task.y + barTop + (isDown ? 0 : BAR);
      const between = isDown ? task.y : task.y + rowHeight;
      const back = isDown ? -5 : 5;
      return [
        {
          id: `${before.id}->${task.id}`,
          from: before.id,
          to: task.id,
          isEarly: task.tooSoon.includes(id),
          line:
            x1 > x0
              ? `M${x0},${y0}H${x1}V${edge}`
              : `M${x0},${y0}H${x0 + TURN}V${between}H${x1}V${edge}`,
          head: `M${x1 - 4},${edge + back}h8l-4,${-back}Z`,
        },
      ];
    }),
  );
  return { tasks, links, height: y };
}

/**
 * Weeks of `timeTicks` start on a Sunday, which is a day too early.
 * @param {readonly [number, number]} domain
 * @param {number} count
 * @param {boolean} [utc]
 */
function mondays([first, last], count, utc) {
  return timeTicks(midnight(first, -1, utc), midnight(last, -1, utc), count, {
    utc,
  }).values.map((value) => midnight(value, 1, utc));
}

/**
 * @param {readonly [number, number]} domain
 * @param {number} width
 * @param {{ locale?: string; utc?: boolean }} [options]
 */
export function planTicks(domain, width, { locale, utc } = {}) {
  const span = domain[1] - domain[0];
  let count = Math.max(1, Math.floor(width / TICK_ROOM));
  for (; ; count--) {
    const { interval, values } = timeTicks(domain[0], domain[1], count, {
      utc,
    });
    const write = axisTimeFormat(interval, domain, locale, { utc });
    const all = (interval === "week" ? mondays(domain, count, utc) : values)
      .filter((value) => value >= domain[0] && value < domain[1])
      .map((value) => ({
        value,
        at: ((value - domain[0]) / span) * 100,
        label: write(value),
      }));
    const hasRoom = all.map(({ at, label }, i) => {
      const next = all[i + 1]?.at ?? 100;
      return ((next - at) / 100) * width >= labelWidth(label) + TICK_GAP;
    });
    // Only the last name can be left out, at the edge.
    if (hasRoom.slice(0, -1).every(Boolean) || count === 1)
      return all.map((tick, i) => (hasRoom[i] ? tick : { ...tick, label: "" }));
  }
}
