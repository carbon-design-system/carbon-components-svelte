// @vitest-environment node
import TimezonePicker from "carbon-components-svelte/TimezonePicker/TimezonePicker.svelte";
import { renderSSR } from "../utils/ssr";

afterEach(() => {
  vi.useRealTimers();
});

describe("TimezonePicker on the server", () => {
  it("reads no clock, so an open menu renders the same at any time", () => {
    const renderOpen = () =>
      renderSSR(TimezonePicker, {
        labelText: "Zone",
        values: ["America/Los_Angeles", "Asia/Tokyo"],
        open: true,
      });
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-01-15T12:00:00Z"));
    const winter = renderOpen();
    vi.setSystemTime(new Date("2026-07-15T12:00:00Z"));
    const summer = renderOpen();

    expect(summer.html).toBe(winter.html);
    expect(winter.document.querySelectorAll('[role="option"]')).toHaveLength(2);
    expect(winter.html).not.toContain("UTC-");
  });

  it("shows offsets on the server from an explicit `date`", () => {
    const { document } = renderSSR(TimezonePicker, {
      labelText: "Zone",
      values: ["America/Los_Angeles"],
      date: new Date("2026-07-15T12:00:00Z"),
      open: true,
    });

    expect(document.querySelector('[role="option"]')).toHaveTextContent(
      "UTC-07:00",
    );
  });
});
