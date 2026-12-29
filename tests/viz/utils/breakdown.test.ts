// @vitest-environment node
import { getBreakdown } from "carbon-components-svelte/viz/utils/breakdown.js";

const rows = [
  { service: "Log storage", region: "Frankfurt", team: "Fraud", value: 16_828 },
  { service: "Log storage", region: "Frankfurt", team: "Reports", value: 5 },
  { service: "Log storage", region: "Madrid", team: "Fraud", value: 918 },
  { service: "Servers", region: "Frankfurt", team: "Cards", value: 1_984 },
  { service: "Databases", region: "Madrid", team: "Cards", value: 787 },
  { service: "Queues", region: "Madrid", team: "Cards", value: 246 },
  { service: "Backups", region: "Frankfurt", team: "Fraud", value: -695 },
  { service: "Backups", region: "Madrid", team: "Fraud", value: -314 },
  { service: "Email", region: "Madrid", team: "Cards", value: 40 },
];
const dimensions = [
  { key: "service", text: "Service" },
  { key: "region", text: "Region" },
  { key: "team", text: "Team" },
];
const base = { rows, dimensions, value: "value" as const };
const logs = { key: "service", value: "Log storage" };

type Column = ReturnType<typeof getBreakdown>[number];

const names = (column: Column) => column.groups.map((group) => group.value);
const addUp = ({ groups, others }: Column) =>
  groups.reduce((total, group) => total + group.total, others?.total ?? 0);

describe("getBreakdown", () => {
  it.each([undefined, 1, 2, 4])(
    "adds every column up to the number above it, with a limit of %s",
    (limit) => {
      const columns = getBreakdown({
        ...base,
        limit,
        path: [logs, { key: "region", value: "Frankfurt" }],
      });

      expect(columns.map(({ total }) => total)).toEqual([
        19_799, 17_751, 16_833,
      ]);
      expect(columns.map(addUp)).toEqual([19_799, 17_751, 16_833]);
    },
  );

  it("folds the smallest groups and lists the rest in the column's direction", () => {
    const [column] = getBreakdown({ ...base, limit: 3 });

    // Backups are the third largest, and go the other way.
    expect(names(column)).toEqual(["Log storage", "Servers", "Backups"]);
    expect(column.others).toMatchObject({ count: 3, total: 1_073 });
  });

  it("keeps a picked group beyond the limit, and never folds one alone", () => {
    const [picked] = getBreakdown({
      ...base,
      limit: 3,
      path: [{ key: "service", value: "Email" }],
    });
    expect(names(picked)).toEqual([
      "Log storage",
      "Servers",
      "Email",
      "Backups",
    ]);
    expect(picked.picked).toBe(2);
    expect(picked.others?.count).toBe(2);

    const [five] = getBreakdown({ ...base, limit: 5 });
    expect(five.groups).toHaveLength(6);
    expect(five.others).toBeNull();
  });

  it("grays nothing when the whole comes to zero", () => {
    const [column] = getBreakdown({
      rows: [
        { service: "Servers", value: 0.1 },
        { service: "Queues", value: 0.2 },
        { service: "Backups", value: -0.3 },
      ],
      dimensions: dimensions.slice(0, 1),
      value: "value",
    });
    expect(column.total).toBe(0);
    expect(column.groups.some((group) => group.against)).toBe(false);
  });

  it("grays what goes against the whole, not against its column", () => {
    const columns = getBreakdown({
      ...base,
      path: [{ key: "service", value: "Backups" }],
    });

    expect(names(columns[1])).toEqual(["Frankfurt", "Madrid"]);
    expect(columns[1].groups.map((group) => group.against)).toEqual([
      true,
      true,
    ]);
  });

  it("offers what is unused and still divides the column", () => {
    const options = (path: { key: string; value: string }[]) =>
      getBreakdown({ ...base, path }).map((column) =>
        column.options.map(({ key }) => key),
      );

    expect(options([logs])).toEqual([
      ["service", "region", "team"],
      ["region", "team"],
    ]);
    // Madrid's log storage has one team, so there is no third column.
    expect(options([logs, { key: "region", value: "Madrid" }])).toHaveLength(2);
  });

  it("takes `next` where it divides the column, else the first that does", () => {
    const split = (next: string) =>
      getBreakdown({ ...base, next, path: [logs] })[1].dimension?.key;

    expect(split("team")).toBe("team");
    expect(split("service")).toBe("region");
  });

  it("ends the path at a group that isn't in the rows", () => {
    const columns = getBreakdown({
      ...base,
      path: [
        { key: "service", value: "Gone" },
        { key: "region", value: "Madrid" },
      ],
    });

    expect(columns).toHaveLength(1);
    expect(columns[0].picked).toBe(-1);
  });

  it("counts a value that isn't a number as nothing", () => {
    const [column] = getBreakdown({
      ...base,
      rows: [
        ...rows,
        { service: "Email", region: "", team: "", value: Number.NaN },
      ],
    });

    expect(column.total).toBe(19_799);
  });
});
