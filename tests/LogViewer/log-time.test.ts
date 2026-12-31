import {
  describeTime,
  formatIso,
} from "carbon-components-svelte/LogViewer/log-time.js";

const TIME = "2026-12-24T09:47:54.983Z";

describe("log times", () => {
  it.each([
    ["Europe/Berlin", "2026-12-24T10:47:54.983+01:00"],
    ["America/St_Johns", "2026-12-24T06:17:54.983-03:30"],
    ["UTC", "2026-12-24T09:47:54.983Z"],
  ])("names the offset of %s", (timeZone, text) => {
    expect(formatIso(TIME, timeZone)).toBe(text);
    expect(new Date(text)).toEqual(new Date(TIME));
  });

  it("has UTC next to another zone, with the date where it differs", () => {
    expect(describeTime(TIME, "Europe/Berlin", "en")).toEqual({
      local: "Dec 24, 2026, 10:47:54.983 UTC+1",
      utc: "09:47:54.983 UTC",
    });
    expect(describeTime(TIME, "Asia/Tokyo", "en")?.utc).toBe(
      "09:47:54.983 UTC",
    );
    expect(describeTime("2026-12-24T18:00:00Z", "Asia/Tokyo", "en")).toEqual({
      local: "Dec 25, 2026, 03:00:00.000 UTC+9",
      utc: "Dec 24, 2026, 18:00:00.000 UTC",
    });
    expect(describeTime(TIME, "UTC", "en")).toEqual({
      local: "Dec 24, 2026, 09:47:54.983 UTC",
      utc: "",
    });
    expect(describeTime("soon", "UTC", "en")).toBeNull();
  });
});
