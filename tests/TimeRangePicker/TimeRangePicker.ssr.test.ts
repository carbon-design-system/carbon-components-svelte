// @vitest-environment node
import TimeRangePicker from "carbon-components-svelte/TimeRangePicker/TimeRangePicker.svelte";
import { renderSSR } from "../utils/ssr";

const now = "2026-11-06T17:30:00.000Z";

function triggerText(props: Record<string, unknown>) {
  const { document } = renderSSR(TimeRangePicker, { now, ...props });
  const parts = document.querySelectorAll(
    ".bx--time-range-picker__trigger bdi",
  );
  return Array.from(parts, (part) => part.textContent).join(" ");
}

describe("TimeRangePicker server render", () => {
  it("names a relative range, and says its times when `now` is given", () => {
    expect(triggerText({ value: { from: "now-15m", to: "now" } })).toBe(
      "Last 15 minutes Nov 6, 5:15 PM – 5:30 PM",
    );
    expect(triggerText({ value: { from: "now-1d/d", to: "now-1d/d" } })).toBe(
      "Yesterday Nov 5, 12:00 AM – 11:59 PM",
    );
  });

  it("reads no clock of the server's own", () => {
    expect(triggerText({ now: undefined })).toBe("Last 15 minutes");
  });

  it("writes an absolute range in the time zone it is given", () => {
    const value = {
      from: "2026-11-06T14:00:00.000Z",
      to: "2026-11-06T17:30:00.000Z",
    };
    expect(triggerText({ value, timeZone: "America/New_York" })).toBe(
      "Nov 6, 9:00 AM – 12:30 PM (UTC−5)",
    );
    expect(triggerText({ value, timeZone: "Asia/Tokyo" })).toBe(
      "Nov 6, 11:00 PM – Nov 7, 2:30 AM (UTC+9)",
    );
  });

  it("uses UTC, not the server's zone, when none is given", () => {
    const value = {
      from: "2026-11-06T14:00:00.000Z",
      to: "2026-11-06T17:30:00.000Z",
    };
    expect(triggerText({ value })).toBe("Nov 6, 2:00 PM – 5:30 PM (UTC)");
  });

  it("renders the closed control with no panel and no timers", () => {
    const { document } = renderSSR(TimeRangePicker, {
      now,
      stepping: true,
      refresh: "auto",
      refreshInterval: 30,
    });
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(
      document
        .querySelector(".bx--time-range-picker__trigger")
        ?.getAttribute("aria-expanded"),
    ).toBe("false");
    expect(
      [...document.querySelectorAll("button")].map(
        (button) =>
          button.getAttribute("aria-label") ??
          button.textContent?.replace(/\s+/g, " ").trim(),
      ),
    ).toContain("Zoom out");
  });

  it("derives the panel's ids from the id, so the server and the browser agree", () => {
    const { document } = renderSSR(TimeRangePicker, {
      id: "latency",
      open: true,
      refresh: "auto",
    });
    expect(
      document.querySelector("#latency")?.getAttribute("aria-controls"),
    ).toBe("latency-panel");
    expect(document.querySelector("#latency-panel")).not.toBeNull();
    for (const inner of ["from", "to", "custom"]) {
      expect(document.querySelector(`#latency-${inner}`)).not.toBeNull();
    }
  });
});
