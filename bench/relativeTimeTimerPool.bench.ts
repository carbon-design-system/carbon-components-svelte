// Pure-logic benchmark: no jsdom, no Svelte, run directly via bun (`bunx ostia bench bench/<this file>.bench.ts`, optionally filtered — see contributing/performance.md).
// subscribeRelativeTimeTick backs every `RelativeTime` instance: one shared
// `setTimeout` for the whole page, set for the soonest moment any
// instance's text changes. Three things matter at scale: subscribing and
// unsubscribing N instances (a table with N timestamp cells mounting and
// unmounting together), a fire where every instance's text changes (N
// callbacks), and a fire where one does (the scan over the other N - 1,
// which every fire pays on a long-lived page).
// `setTimeout`/`clearTimeout` are stubbed to capture the fire callback and
// invoke it directly, so the fire groups measure dispatch cost without
// waiting on real elapsed time. Only while a task runs: `ostia ab` loads this
// file twice, once per side, and the second stub would catch the fires of both.
import { group, range, task } from "ostia";
import { subscribeRelativeTimeTick } from "../src/utils/relative-time-timer-pool.js";

let capturedFire: (() => void) | undefined;
let nextTimeoutId = 0;
const timers = globalThis as unknown as Record<
  "setTimeout" | "clearTimeout",
  unknown
>;
const { setTimeout, clearTimeout } = timers;
const stub = {
  before: () => {
    timers.setTimeout = (fn: () => void) => {
      capturedFire = fn;
      return ++nextTimeoutId;
    };
    timers.clearTimeout = () => {};
  },
  after: () => {
    timers.setTimeout = setTimeout;
    timers.clearTimeout = clearTimeout;
  },
};

const changesNow = () => 0;
const changesLater = (now: number) => now + 60_000;

group(
  "N instances subscribing + unsubscribing",
  () => {
    for (const size of range(10, 1000)) {
      task(
        `${size} instances`,
        () => {
          const unsubscribes: Array<() => void> = [];
          for (let i = 0; i < size; i++) {
            unsubscribes.push(
              subscribeRelativeTimeTick(changesLater, () => {}),
            );
          }
          for (const unsubscribe of unsubscribes) unsubscribe();
        },
        stub,
      );
    }
  },
  { gc: true },
);

// Every group's setup runs before any task, and the pool is one per page,
// so each task subscribes its instances in `before` and drops them in
// `after` instead of at registration.
function fireTask(
  size: number,
  nextChange: (i: number) => (now: number) => number,
) {
  let unsubscribes: Array<() => void> = [];
  task(
    `${size} instances`,
    () => {
      for (let i = 0; i < 200; i++) capturedFire?.();
    },
    {
      before: () => {
        stub.before();
        unsubscribes = [];
        for (let i = 0; i < size; i++) {
          unsubscribes.push(subscribeRelativeTimeTick(nextChange(i), () => {}));
        }
      },
      after: () => {
        for (const unsubscribe of unsubscribes) unsubscribe();
        stub.after();
      },
    },
  );
}

group("fire where every text changes, 200 fires", () => {
  for (const size of range(10, 1000)) fireTask(size, () => changesNow);
});

group("fire where one text changes, 200 fires", () => {
  for (const size of range(10, 1000)) {
    fireTask(size, (i) => (i === 0 ? changesNow : changesLater));
  }
});
