// @vitest-environment node
import {
  type ChartAnnotation,
  placeAnnotations,
} from "../../../src/viz/Chart/annotation-layout.js";
import {
  buildGroups,
  buildScales,
  resolveDomain,
} from "../../../src/viz/Chart/model.js";

type Row = [x: number | string | Date, y: number];
type Label = NonNullable<ReturnType<typeof placeAnnotations>[number]["label"]>;

function place(
  rows: ReadonlyArray<Row>,
  items: ReadonlyArray<ChartAnnotation>,
  { bars = false, width = 400, horizontal = false } = {},
) {
  const built = buildGroups(rows, {
    x: (row: Row) => row[0],
    y: (row: Row) => row[1],
    series: () => "a",
    band: bars,
  });
  const domain = resolveDomain(built, { zero: true });
  const scales = buildScales(
    domain,
    { width, height: 240 },
    { orientation: horizontal ? "horizontal" : "vertical" },
  );
  const at = ([x, y]: [number, number]) => {
    const [along, across] = [scales.x.map(x), scales.y.map(y)];
    return horizontal ? { x: across, y: along } : { x: along, y: across };
  };
  return { placed: placeAnnotations(items, built.groups, scales, bars), at };
}

/** Whether a line between two points of the plot runs through a box. */
function crosses(
  from: { x: number; y: number },
  to: { x: number; y: number },
  { box }: Label,
) {
  return Array.from({ length: 501 }, (_, i) => i / 500).some((part) => {
    const x = from.x + (to.x - from.x) * part;
    const y = from.y + (to.y - from.y) * part;
    return (
      x > box.x && x < box.x + box.width && y > box.y && y < box.y + box.height
    );
  });
}

describe("placeAnnotations", () => {
  // Parts per hour, from 6 AM. A press stops from 1 to 4 PM.
  const ROWS = [
    90, 448, 420, 412, 443, 430, 372, 290, 198, 196, 414, 443, 415, 387, 441,
    424, 40,
  ].map((count, i): Row => [6 + i, count]);

  test("puts a label beside its point, clear of the line", () => {
    const { placed, at } = place(ROWS, [
      { x: 13, y: 290, label: "Press 4 stopped" },
      { x: 16, y: 414, label: "Seals changed" },
    ]);
    const labels = placed.flatMap(({ label }) => label ?? []);
    const points = ROWS.map((row) => at(row as [number, number]));

    expect(labels).toHaveLength(2);
    for (const label of labels) {
      expect(
        points.slice(1).filter((point, i) => crosses(points[i], point, label)),
      ).toEqual([]);
    }
  });

  test.each([1, 2, 3, 4, 5, 6])(
    "keeps the line to a label off the other labels, every %i hours",
    (every) => {
      const items = ROWS.filter((_, i) => i % every === 0).map(([x, y]) => ({
        x,
        y,
        label: `Release ${x}`,
      }));
      const labels = place(ROWS, items).placed.flatMap(
        ({ label }) => label ?? [],
      );

      expect(labels.length).toBeGreaterThan(1);
      for (const { leader } of labels) {
        const { x1, y1, x2, y2 } = leader;
        expect(
          labels.filter((other) =>
            crosses({ x: x1, y: y1 }, { x: x2, y: y2 }, other),
          ),
        ).toEqual([]);
      }
    },
  );

  test("centers a label over its bar, or past the end of one that lies", () => {
    const rows: Row[] = [
      ["Mon", 80],
      ["Tue", 30],
      ["Wed", 80],
    ];
    const note = [{ x: "Tue", y: 30, label: "Closed" }];
    const [standing] = place(rows, note, { bars: true }).placed;
    const [lying] = place(rows, note, { bars: true, horizontal: true }).placed;

    expect(standing.label?.text).toMatchObject({
      x: standing.x,
      anchor: "middle",
    });
    expect(standing.label?.box.y).toBeLessThan(standing.y);
    expect(lying.label?.text.anchor).toBe("start");
    expect(lying.label?.leader.y2).toBe(lying.y);
  });

  test("finds the slot of a day that is drawn as a bar", () => {
    const day = (date: number) => new Date(2026, 11, date);
    const { placed } = place(
      [
        [day(1), 4],
        [day(2), 6],
      ],
      [
        { x: day(2), y: 6, label: "Holiday" },
        { x: day(9), y: 6, label: "Not here" },
      ],
      { bars: true },
    );

    expect(placed.map(({ item }) => item.label)).toEqual(["Holiday"]);
  });

  test("leaves out a label without room, but not its point", () => {
    const { placed } = place(
      ROWS,
      [{ x: 12, y: 50, label: "A label that is wider than the whole chart" }],
      { width: 160 },
    );

    expect(placed).toMatchObject([{ index: 0, label: null }]);
  });
});
