// @ts-check

/** The words of the chart, so an app can translate them. */
export const EVENT_WORDS = {
  kind: "Kind",
  label: "Event",
  time: "Time",
  /** @param {string} count */
  events: (count) => `${count} events`,
  /** @param {string} count */
  more: (count) => `${count} more`,
};
