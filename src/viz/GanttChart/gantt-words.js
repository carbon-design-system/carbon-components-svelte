// @ts-check

/** The words of the chart, so an app can translate them. */
export const GANTT_WORDS = {
  task: "Task",
  group: "Group",
  dates: "Dates",
  noDates: "No dates",
  start: "Start",
  end: "End",
  state: "State",
  progress: "Progress",
  waitsFor: "Waits for",
  /** @param {string} task */
  notOver: (task) => `${task}, not over yet`,
  today: "Today",
  done: "Done",
  running: "In progress",
  planned: "Planned",
  late: "Late",
  /** @param {number} days */
  lateBy: (days) =>
    days === 0 ? "Late" : `${days} ${days === 1 ? "day" : "days"} late`,
};
