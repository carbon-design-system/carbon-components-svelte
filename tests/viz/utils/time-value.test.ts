// @vitest-environment node
import { toTime } from "../../../src/viz/utils/time-value.js";

describe("toTime", () => {
  const { TZ } = process.env;

  afterEach(() => {
    process.env.TZ = TZ ?? "UTC";
  });

  test("starts a day without a time at midnight on the clock of the reader", () => {
    process.env.TZ = "America/New_York";
    expect(new Date(toTime("2026-03-01")).getDate()).toBe(1);
    expect(toTime("2026-03-01", true)).toBe(Date.UTC(2026, 2, 1));
    expect(toTime("2026-03-01T06:00Z")).toBe(Date.UTC(2026, 2, 1, 6));
  });

  test.each([[null], [undefined], ["soon"], [new Date("soon")]])(
    "gives NaN for %s",
    (value) => {
      expect(toTime(value)).toBeNaN();
    },
  );
});
