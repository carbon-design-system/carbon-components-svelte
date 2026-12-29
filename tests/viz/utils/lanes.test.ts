// @vitest-environment node
import { getLaneLayout } from "carbon-components-svelte/viz/utils/lanes.js";

const lanes = [
  { id: "ines", name: "Ines Albrecht" },
  { id: "agent", name: "Agent" },
];
const second = 1000;
const wide = (ids: string[]) =>
  Object.fromEntries(ids.map((id) => [id, 84] as const));
const layout = (
  events: Parameters<typeof getLaneLayout>[0]["events"],
  rest: Partial<Parameters<typeof getLaneLayout>[0]> = {},
) =>
  getLaneLayout({
    lanes,
    events,
    width: 608,
    domain: [0, 60 * second],
    textWidths: wide(events.map(({ id }) => id)),
    ...rest,
  });

describe("getLaneLayout", () => {
  it("leaves out what lies before or after the domain", () => {
    const { lanes: rows, links } = layout(
      [
        { id: "before", lane: "ines", start: -9 * second, text: "" },
        {
          id: "into",
          lane: "ines",
          start: -9 * second,
          end: 9 * second,
          text: "",
        },
        {
          id: "running",
          lane: "agent",
          start: -9 * second,
          state: "open",
          text: "",
        },
        {
          id: "after",
          lane: "agent",
          start: 61 * second,
          because: "into",
          text: "",
        },
      ],
      { now: 5 * second },
    );
    expect(rows.map((row) => row.bars.map((bar) => bar.event.id))).toEqual([
      ["into"],
      ["running"],
    ]);
    expect(links).toEqual([]);
  });

  it("puts bars that would touch below each other, and grows the lane", () => {
    // Bars are 100px wide, and 10 seconds are 100px.
    const { lanes: rows, height } = layout([
      { id: "a", lane: "ines", start: 0, text: "" },
      { id: "b", lane: "ines", start: 10 * second, text: "" },
      { id: "c", lane: "ines", start: 21 * second, text: "" },
      { id: "d", lane: "agent", start: 0, text: "" },
    ]);

    expect(rows[0].bars.map(({ x, y }) => [x, y])).toEqual([
      [8, 8],
      [108, 36],
      [218, 8],
    ]);
    expect(rows.map((row) => row.height)).toEqual([69, 41]);
    expect(rows[1].bars[0].y).toBe(77);
    expect(height).toBe(110);
  });

  it("ends an open event at now, and keeps room for its text", () => {
    const [{ bars }] = layout(
      [
        { id: "a", lane: "ines", start: 0, text: "", state: "open" },
        {
          id: "b",
          lane: "ines",
          start: 29 * second,
          text: "",
          state: "open",
        },
      ],
      { now: 30 * second },
    ).lanes;

    expect(bars.map((bar) => bar.width)).toEqual([300, 100]);
  });

  it("ends the axis late enough for the last bar", () => {
    const events = [
      { id: "a", lane: "ines", start: 0, text: "" },
      { id: "b", lane: "ines", start: 60 * second, text: "" },
    ];
    const { lanes: rows, domain } = layout(events, { domain: undefined });
    const last = rows[0].bars[1];

    expect(domain[1]).toBeGreaterThan(60 * second);
    expect(last.x).toBeCloseTo(8 + (60 * second * 600) / domain[1]);
    expect(last.x + last.width).toBeLessThanOrEqual(608);

    // A range that is given stays as it is, and the bar moves in instead.
    const given = layout(events);
    expect(given.lanes[0].bars[1].x).toBe(508);
  });

  it("marks what came after the picked event", () => {
    const { lanes: rows } = layout(
      [
        { id: "a", lane: "ines", start: 0, text: "" },
        { id: "b", lane: "agent", start: 10 * second, text: "" },
        { id: "c", lane: "ines", start: 30 * second, text: "" },
      ],
      { selectedId: "b" },
    );

    expect(
      rows.flatMap((row) => row.bars.map((bar) => [bar.event.id, bar.later])),
    ).toEqual([
      ["a", false],
      ["c", true],
      ["b", false],
    ]);
  });

  it("joins a cause to its effect", () => {
    const draw = (start: number, lane = "agent") =>
      layout([
        { id: "a", lane: "ines", start: 20 * second, text: "" },
        { id: "b", lane, start: start * second, text: "", because: "a" },
      ]).links.map(({ d }) => d);

    // Down from the edge of the cause.
    expect(draw(22)).toEqual(["M208 32V61H228"]);
    // Around, where the effect starts at the same time or before.
    expect(draw(20)).toEqual(["M208 20H200V61H208"]);
    // Along the line that both are in.
    expect(draw(40, "ines")).toEqual(["M308 20H408"]);
  });

  it("draws no line to an event that isn't there", () => {
    expect(
      layout([{ id: "a", lane: "ines", start: 0, text: "", because: "gone" }])
        .links,
    ).toEqual([]);
  });

  it("leaves out an event without a time, and reads `null` as no end", () => {
    const events = JSON.parse(
      `[{"id":"a","lane":"ines","start":null,"text":""},
        {"id":"b","lane":"ines","start":${10 * second},"end":null,"text":"","state":"open"}]`,
    );
    events.push({ ...events[1], id: "c", start: new Date("later") });
    const { lanes: rows, domain } = layout(events, {
      domain: undefined,
      now: 40 * second,
    });

    expect(rows[0].bars.map((bar) => bar.event.id)).toEqual(["b"]);
    expect(rows[0].bars[0].width).toBeGreaterThan(500);
    expect(domain[0]).toBe(10 * second);
  });

  it("has an axis without events", () => {
    expect(layout([], { domain: undefined }).height).toBe(82);
  });
});
