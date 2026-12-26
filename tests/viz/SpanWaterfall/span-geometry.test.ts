import { buildSpans } from "../../../src/viz/SpanWaterfall/span-geometry.js";

type Span = {
  id: string;
  parent: string | null;
  name: string;
  service: string;
  start: number;
  ms: number;
};

const trace: Span[] = [
  {
    id: "gw",
    parent: null,
    name: "route",
    service: "gateway",
    start: 0,
    ms: 160,
  },
  {
    id: "api",
    parent: "gw",
    name: "GET /checkout",
    service: "api",
    start: 20,
    ms: 90,
  },
  {
    id: "db",
    parent: "api",
    name: "query orders",
    service: "db",
    start: 35,
    ms: 40,
  },
  {
    id: "cache",
    parent: "api",
    name: "cache get",
    service: "cache",
    start: 80,
    ms: 12,
  },
  {
    id: "auth",
    parent: "gw",
    name: "session",
    service: "auth",
    start: 22,
    ms: 28,
  },
  {
    id: "render",
    parent: "gw",
    name: "html",
    service: "api",
    start: 115,
    ms: 45,
  },
];

const options = {
  id: (row: Span) => row.id,
  parent: (row: Span) => row.parent,
  start: (row: Span) => row.start,
  duration: (row: Span) => row.ms,
  label: (row: Span) => row.name,
  group: (row: Span) => row.service,
};

describe("buildSpans", () => {
  test("orders spans depth first with their depth, and places them on the trace", () => {
    const tree = buildSpans(trace, options);
    expect(tree.domain).toEqual([0, 160]);
    expect(tree.rows.map((row) => `${row.span.depth}:${row.key}`)).toEqual([
      "0:gw",
      "1:api",
      "2:db",
      "2:cache",
      "1:auth",
      "1:render",
    ]);
    const api = tree.rows[1];
    expect(api.extent).toEqual({ startPct: 12.5, widthPct: 56.25 });
    expect(api.span).toMatchObject({ offset: 20, duration: 90, parent: "gw" });
    expect(api.branch).toBe(true);
  });

  test("marks the critical path: from each root, the child that ends last", () => {
    const tree = buildSpans(trace, options);
    expect(
      tree.rows.filter((row) => row.span.critical).map((row) => row.key),
    ).toEqual(["gw", "render"]);
  });

  test("colors by group in first-seen order and lists the groups", () => {
    const tree = buildSpans(trace, { ...options, groups: { db: "warning" } });
    expect(tree.groups.map((entry) => entry.key)).toEqual([
      "gateway",
      "api",
      "db",
      "cache",
      "auth",
    ]);
    expect(tree.rows[2].bars[0].color).toBe("var(--cds-viz-warning)");
    expect(tree.rows[1].bars[0].color).toBe(tree.rows[5].bars[0].color);
  });

  test("leaves out what is under a collapsed span", () => {
    const tree = buildSpans(trace, { ...options, collapsed: ["api"] });
    expect(tree.rows.map((row) => row.key)).toEqual([
      "gw",
      "api",
      "auth",
      "render",
    ]);
    expect(tree.rows[1]).toMatchObject({ collapsed: true, branch: true });
  });

  test("labels the axis with offsets, or with times when absolute", () => {
    const relative = buildSpans(trace, { ...options, locale: "en-US" });
    expect(relative.ticks[0]).toEqual({ value: 0, pct: 0, label: "0" });
    expect(relative.ticks.at(-1)?.label).toBe("150ms");

    const at = (ms: number) => new Date(2026, 0, 1, 9, 0, 0, ms).getTime();
    const dated = trace.map((row) => ({ ...row, start: at(row.start * 1000) }));
    const absolute = buildSpans(dated, {
      ...options,
      duration: (row: Span) => row.ms * 1000,
      absolute: true,
      locale: "en-US",
    });
    expect(absolute.ticks[0].label).toMatch(/9:00/);
    expect(absolute.ticks.length).toBeGreaterThan(1);

    // A trace shorter than a second has no times of day to show.
    const brief = buildSpans(
      trace.map((row) => ({ ...row, start: at(row.start) })),
      { ...options, absolute: true, locale: "en-US" },
    );
    expect(brief.ticks.map((tick) => tick.label)).toEqual([
      "0",
      "50ms",
      "100ms",
      "150ms",
    ]);
  });

  test.each([
    [2500, ["0", "500ms", "1s", "1.5s", "2s", "2.5s"]],
    [70_000, ["0", "15s", "30s", "45s", "1m"]],
    [41 * 60_000, ["0", "10m", "20m", "30m", "40m"]],
    [150 * 60_000, ["0", "30m", "1h", "1h 30m", "2h", "2h 30m"]],
    [60 * 3_600_000, ["0", "12h", "1d", "1d 12h", "2d", "2d 12h"]],
    [12 * 86_400_000, ["0", "2d", "4d", "6d", "8d", "10d", "12d"]],
  ])("counts the axis of %d ms in whole units of time", (ms, labels) => {
    const tree = buildSpans([{ ...trace[0], start: 0, ms }], {
      ...options,
      locale: "en-US",
    });
    expect(tree.ticks.map((tick) => tick.label)).toEqual(labels);
  });

  test("clips to a fixed domain and drops a span with no usable time", () => {
    const tree = buildSpans(
      [
        ...trace,
        {
          id: "bad",
          parent: "gw",
          name: "?",
          service: "x",
          start: Number.NaN,
          ms: 1,
        },
      ],
      { ...options, domain: [51, 120] },
    );
    expect(tree.rows.some((row) => row.key === "bad")).toBe(false);
    const gw = tree.rows[0];
    expect(gw.extent).toEqual({ startPct: 0, widthPct: 100 });
    expect(gw.span.from).toBe(0);
    // `auth` ended before the range: it keeps its row and has no bar.
    const auth = tree.rows.find((row) => row.key === "auth");
    expect(auth).toMatchObject({ extent: null, bars: [] });
  });

  test("draws the parts of a span, and takes its extent from them", () => {
    const [row] = buildSpans([{ id: "call" }], {
      id: (call) => call.id,
      parent: () => null,
      start: () => Number.NaN,
      group: () => "agent",
      parts: () => [
        { start: 0, duration: 30, group: "model" },
        { start: 50, end: 100, group: "tool", failed: true },
      ],
    }).rows;
    expect(row.span).toMatchObject({ from: 0, to: 100, failed: false });
    expect(row.parted).toBe(true);
    expect(
      row.bars.map((bar) => [bar.group, bar.startPct, bar.widthPct]),
    ).toEqual([
      ["model", 0, 30],
      ["tool", 50, 50],
    ]);
    expect(row.bars[1].color).toBe("var(--cds-viz-error)");
  });

  test("cuts a cycle at its first span, and survives a very deep trace", () => {
    const at = { start: () => 0, duration: () => 1 };
    const loop = buildSpans(
      [
        { id: "a", parent: "c" },
        { id: "b", parent: "a" },
        { id: "c", parent: "b" },
      ],
      { id: (row) => row.id, parent: (row) => row.parent, ...at },
    );
    expect(loop.rows.map((row) => `${row.span.depth}:${row.key}`)).toEqual([
      "0:a",
      "1:b",
      "2:c",
    ]);

    const deep = buildSpans(
      Array.from({ length: 20_000 }, (_, i) => i),
      { id: (i) => i, parent: (i) => (i === 0 ? null : i - 1), ...at },
    );
    expect(deep.rows).toHaveLength(20_000);
    expect(deep.rows.at(-1)?.span.depth).toBe(19_999);
  });
});
