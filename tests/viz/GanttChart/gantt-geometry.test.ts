import {
  placePlan,
  planTicks,
  readPlan,
  type ReadTask,
} from "carbon-components-svelte/viz/GanttChart/gantt-geometry.js";

type Row = {
  id: string;
  start: string;
  end: string;
  done?: number;
  after?: string | string[];
  stream?: string;
};
const DAY = 86_400_000;
const at = (day: string) => new Date(`${day}T00:00`).getTime();
const read: ReadTask<Row> = {
  id: (row) => row.id,
  start: (row) => row.start,
  end: (row) => row.end,
  progress: (row) => row.done,
  dependsOn: (row) => row.after,
};
const row = (id: string, start: number, end: number, more = {}): Row => ({
  id,
  start: `2026-12-${String(start).padStart(2, "0")}`,
  end: `2026-12-${String(end).padStart(2, "0")}`,
  ...more,
});
const sizes = { width: 1000, rowHeight: 28, groupHeight: 32, barTop: 6 };

describe("readPlan", () => {
  it("counts the last day, and the days since a task should have ended", () => {
    const today = at("2026-12-14");
    const { tasks, domain } = readPlan(
      [
        row("late", 1, 9, { done: 0.7 }),
        row("done", 1, 9, { done: 1 }),
        row("lastDay", 1, 14, { done: 0.5 }),
        row("first", 14, 14),
        row("later", 15, 18),
      ],
      read,
      { today },
    );
    expect(
      tasks.map(({ state, daysLate, duration }) => [
        state,
        daysLate,
        duration / DAY,
      ]),
    ).toEqual([
      ["late", 5, 9],
      ["done", 0, 9],
      ["running", 0, 14],
      // One that ends today isn't late yet.
      ["planned", 0, 1],
      ["planned", 0, 4],
    ]);
    expect(tasks[0].until).toBe(today);
    expect(tasks[3].isPoint).toBe(true);
    expect(domain).toEqual([at("2026-12-01"), at("2026-12-19")]);
  });

  it("calls nothing late when nobody says what is done", () => {
    const [task] = readPlan(
      [row("a", 1, 9)],
      { ...read, progress: undefined },
      { today: at("2026-12-14") },
    ).tasks;
    expect(task).toMatchObject({ state: "planned", progress: null });
  });

  it("is late from the moment a task with a time should have ended", () => {
    const own = { id: "a", start: "2026-12-14T08:00", end: "2026-12-14T12:00" };
    const [task] = readPlan([own], read, {
      today: new Date("2026-12-14T15:00").getTime(),
    }).tasks;
    expect(task).toMatchObject({ state: "late", daysLate: 0 });
  });

  it("keeps a row without dates out of the time, and groups together", () => {
    const { groups, domain } = readPlan(
      [
        row("a", 1, 2, { stream: "Hall" }),
        row("b", 1, 2, { stream: "Press" }),
        row("c", 1, 2, { stream: "Hall" }),
        { id: "d", start: "", end: "2026-12-02", stream: "Hall" },
      ],
      { ...read, group: (own) => own.stream ?? "" },
    );
    expect(groups.map(({ key, tasks }) => [key, tasks.length])).toEqual([
      ["Hall", 3],
      ["Press", 1],
    ]);
    expect(groups[0].tasks.map(({ hasDates }) => hasDates)).toEqual([
      true,
      true,
      false,
    ]);
    expect(domain).toEqual([at("2026-12-01"), at("2026-12-03")]);
  });

  it("waits for tasks of the plan only, and not for itself", () => {
    const { tasks } = readPlan(
      [row("a", 1, 2), row("b", 3, 4, { after: ["a", "gone", "b"] })],
      read,
    );
    expect(tasks[1].waitsFor).toEqual(["a"]);
  });
});

describe("placePlan", () => {
  const place = (rows: Row[], today?: string) =>
    placePlan(
      readPlan(rows, read, { today: today ? at(today) : undefined }),
      sizes,
    );

  it("marks a task that starts before what it waits for is over", () => {
    const { links } = place(
      [
        row("a", 1, 9, { done: 0.5 }),
        row("sameDay", 9, 12, { after: "a" }),
        row("nextDay", 10, 12, { after: ["a", "a", "gone", "nextDay"] }),
      ],
      "2026-12-10",
    );
    expect(links.map(({ id, isEarly }) => [id, isEarly])).toEqual([
      ["a->sameDay", true],
      ["a->nextDay", false],
    ]);
    // It is late, so its end moves with today.
    const later = place(
      [row("a", 1, 9, { done: 0.5 }), row("b", 10, 12, { after: "a" })],
      "2026-12-12",
    );
    expect(later.links[0].isEarly).toBe(true);
  });

  it("has nothing early about a task that is done", () => {
    const early = (first: number, second: number) =>
      place([
        row("a", 1, 9, { done: first }),
        row("b", 5, 12, { done: second, after: "a" }),
      ]).links[0].isEarly;
    expect(early(0.5, 0)).toBe(true);
    expect(early(0.5, 1)).toBe(false);
    expect(early(1, 0)).toBe(false);
  });

  it("starts a link at the end of a late task's stripes", () => {
    const { tasks, links } = place(
      [row("a", 1, 5, { done: 0.5 }), row("b", 18, 20, { after: "a" })],
      "2026-12-11",
    );
    expect(tasks[0]).toMatchObject({ left: 0, right: 25, over: 50 });
    expect(links[0].line).toMatch(/^M500,14H/);
  });

  it("puts a diamond at the middle of its day, as one mark", () => {
    const { tasks } = place([row("a", 1, 4), row("b", 3, 3)]);
    expect(tasks[1]).toMatchObject({ left: 62.5, right: 62.5, over: 62.5 });
  });

  it("has no bar for what is out of the time that is shown", () => {
    const plan = readPlan(
      [row("a", 1, 4), row("b", 3, 12), row("c", 20, 24)],
      read,
      { domain: ["2026-12-05", "2026-12-15"] },
    );
    const { tasks } = placePlan(plan, sizes);
    expect(tasks.map(({ isOut }) => isOut)).toEqual([true, false, true]);
    expect(tasks[1].left).toBe(0);
  });
});

describe("planTicks", () => {
  it("starts weeks on a Monday, and leaves room for each name", () => {
    const domain = [at("2026-11-02"), at("2027-02-23")] as const;
    const ticks = planTicks(domain, 1100, { locale: "en-US" });
    expect(ticks.length).toBeGreaterThan(10);
    // The plan starts on a Monday, which is a line too.
    expect(ticks[0]).toMatchObject({ at: 0, label: "Nov 2" });
    expect(new Set(ticks.map(({ value }) => new Date(value).getDay()))).toEqual(
      new Set([1]),
    );
    for (const width of [120, 333, 700, 1100]) {
      const all = planTicks(domain, width, { locale: "en-US" });
      const gaps = all
        .slice(1)
        .map(({ at: next }, i) => ((next - all[i].at) / 100) * width);
      expect(Math.min(...gaps)).toBeGreaterThanOrEqual(30);
    }
  });
});
