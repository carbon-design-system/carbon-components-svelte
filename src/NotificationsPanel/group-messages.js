// @ts-check
import {
  getDateTimeFormatter,
  getRelativeTimeFormatter,
} from "../utils/intl-formatter-cache.js";
import { diffCalendarDays, hostTimeZone } from "../utils/zoned-time.js";

/**
 * @typedef {import("../Notification/messages.d.ts").Message} Message
 * @typedef {{ now: number, locale?: string, timeZone?: string }} TimeOptions
 */

/**
 * A job that runs is not news until it ends.
 * @param {Message} message
 */
export function isNew({ read, needsAction, progress }) {
  return !read && (needsAction || !progress);
}

/**
 * "Today", "Yesterday", or a date such as "Friday, December 18", in `locale`.
 * @param {number} time
 * @param {number} daysAgo
 * @param {TimeOptions} options
 */
function dayLabel(time, daysAgo, { now, locale, timeZone }) {
  if (daysAgo <= 1) {
    const text = getRelativeTimeFormatter(locale, { numeric: "auto" }).format(
      -daysAgo,
      "day",
    );
    return text.charAt(0).toLocaleUpperCase() + text.slice(1);
  }
  const year = getDateTimeFormatter("en", { year: "numeric", timeZone });
  return getDateTimeFormatter(locale, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: year.format(time) === year.format(now) ? undefined : "numeric",
    timeZone,
  }).format(time);
}

/**
 * Gives what needs somebody its place by `priority`. While the panel shows
 * such messages, one that arrives comes first, so it moves none of them.
 * @param {ReadonlyArray<Message>} messages
 * @param {Map<string, number>} places The places so far, by message id.
 */
export function placeMessages(messages, places) {
  const attention = messages.filter((message) => message.needsAction);
  const isShown = attention.some(({ id }) => places.has(id));
  for (const { id, priority } of attention) {
    if (places.has(id)) continue;
    places.set(id, isShown ? Number.POSITIVE_INFINITY : (priority ?? 0));
  }
  return places;
}

/**
 * In the order of the panel: what needs somebody, by its place, what runs,
 * then the rest by calendar day. Messages otherwise keep their order, and a
 * group is there only with a message in it. A time in the future counts as
 * today.
 * @param {ReadonlyArray<Message>} messages
 * @param {TimeOptions & { attention: string, running: string, places?: ReadonlyMap<string, number> }} options
 * @returns {Array<{ key: string, label: string, messages: Message[] }>}
 */
export function groupMessages(
  messages,
  { attention, running, places, ...options },
) {
  /** @type {Map<string, { key: string, label: string, messages: Message[] }>} */
  const groups = new Map([
    ["attention", { key: "attention", label: attention, messages: [] }],
    ["running", { key: "running", label: running, messages: [] }],
  ]);
  const zone = options.timeZone ?? hostTimeZone();
  for (const message of messages) {
    let key = message.progress ? "running" : "";
    if (message.needsAction) key = "attention";
    if (!key) {
      const { timestamp } = message;
      const daysAgo = Math.max(
        diffCalendarDays(timestamp, options.now, zone),
        0,
      );
      key = `day-${daysAgo}`;
      if (!groups.has(key)) {
        const label = dayLabel(timestamp, daysAgo, options);
        groups.set(key, { key, label, messages: [] });
      }
    }
    groups.get(key)?.messages.push(message);
  }
  const placeOf = (/** @type {Message} */ { id }) => places?.get(id) ?? 0;
  groups.get("attention")?.messages.sort((a, b) => {
    const first = placeOf(a);
    const second = placeOf(b);
    // Two that arrived are both at infinity, whose difference is no number.
    return first === second ? 0 : second - first;
  });
  return [...groups.values()].filter((group) => group.messages.length > 0);
}

/**
 * The first `max` messages of all groups together. `total` is how many a
 * group has with those that don't show.
 * @template {{ messages: Message[] }} Group
 * @param {Group[]} groups
 * @param {number} max
 * @returns {Array<Group & { total: number }>}
 */
export function limitGroups(groups, max) {
  let left = max;
  return groups.flatMap((group) => {
    const messages = group.messages.slice(0, Math.max(left, 0));
    left -= messages.length;
    return messages.length > 0
      ? [{ ...group, messages, total: group.messages.length }]
      : [];
  });
}

/**
 * The time of day, with the date for another day than today when no heading
 * says it.
 * @param {number} time
 * @param {TimeOptions & { withDate: boolean }} options
 */
export function messageTime(time, { now, locale, timeZone, withDate }) {
  const isToday = diffCalendarDays(time, now, timeZone ?? hostTimeZone()) <= 0;
  return getDateTimeFormatter(
    locale,
    withDate && !isToday
      ? {
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
          timeZone,
        }
      : { timeStyle: "short", timeZone },
  ).format(time);
}
