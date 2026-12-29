// @vitest-environment node
import {
  heldPins,
  orderByPin,
  pinColumns,
  pinnedOffsets,
  pinOfHeading,
} from "carbon-components-svelte/DataTable/pinned-columns.js";

const start = "start" as const;
const end = "end" as const;
const headers = orderByPin([
  { key: "site" },
  { key: "actions", columnPinned: end },
  { key: "id", columnPinned: start },
  { key: "amount", columnPinned: end },
  { key: "name", columnPinned: start },
]);
const keys = (columns: ReadonlyArray<{ key: string }>) =>
  columns.map(({ key }) => key).join();

describe("pinned columns", () => {
  it("shows pinned columns at their edge, in the order of `headers`", () => {
    expect(keys(headers)).toBe("id,name,site,actions,amount");
  });

  it("adds up the widths from each edge, with the leading columns", () => {
    const pins = pinColumns(headers, ["#expand"]);
    if (!pins) throw new Error("no pins");
    const widths: Record<string, string> = {
      "#expand": "2.5rem",
      id: "120px",
      name: "20%",
      amount: "8rem",
    };
    expect(pinnedOffsets(pins, (name) => widths[name]).split("; ")).toEqual([
      "--ccs-pinned-start-0: 0px",
      "--ccs-pinned-start-1: 2.5rem",
      "--ccs-pinned-start-2: calc(2.5rem + 120px)",
      "--ccs-pinned-start: calc(2.5rem + 120px + 0px)",
      "--ccs-pinned-end-0: 0px",
      "--ccs-pinned-end-1: 8rem",
      "--ccs-pinned-end: calc(8rem + 0px)",
    ]);
    expect(pins.columns.name.style).toContain("--ccs-pinned-start-2");
    expect(pins.columns.actions.style).toContain("--ccs-pinned-end-1");
  });

  it("leaves the leading columns alone without a pin at the start", () => {
    const pins = pinColumns([{ key: "a", columnPinned: end }], ["#expand"]);
    expect(pins).toMatchObject({ leading: {}, start: [], end: ["a"] });
    expect(pinColumns([{ key: "a" }], ["#expand"])).toBeNull();
  });

  it("pins a heading over pinned columns from its outer edge", () => {
    const pins = pinColumns(headers, []);
    const edge = expect.stringContaining("-edge");
    expect(pinOfHeading(pins, headers.slice(0, 2))).toEqual({
      class: edge,
      style: pins?.columns.id.style,
    });
    expect(pinOfHeading(pins, headers.slice(3))).toEqual({
      class: edge,
      style: pins?.columns.amount.style,
    });
    expect(pinOfHeading(pins, headers.slice(1, 3))).toBeUndefined();
  });

  it.each([
    [600, { start: true, end: true }],
    [459, { start: true, end: false }],
    [359, { start: false, end: false }],
  ])("keeps 160px to scroll in a room of %d", (room, held) => {
    expect(heldPins(room, 200, 100)).toEqual(held);
  });
});
