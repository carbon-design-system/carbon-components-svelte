export type GanttWords = {
  /** The headers of the table and of the CSV file. */
  task: string;
  group: string;
  dates: string;
  /** For a task without a start or an end. */
  noDates: string;
  start: string;
  end: string;
  state: string;
  progress: string;
  waitsFor: string;
  /** A task that isn't over when the one that waits for it starts. */
  notOver: (task: string) => string;
  /** Over the line at `today`. */
  today: string;
  /** What a bar stands for. */
  done: string;
  running: string;
  planned: string;
  late: string;
  /** Next to a late bar. `days` is 0 on the day the task should have ended. */
  lateBy: (days: number) => string;
};

export const GANTT_WORDS: GanttWords;
