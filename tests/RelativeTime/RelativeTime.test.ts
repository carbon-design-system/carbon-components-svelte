import { render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import RelativeTime from "./RelativeTime.test.svelte";
import RelativeTimeLive from "./RelativeTimeLive.test.svelte";
import RelativeTimeLivePair from "./RelativeTimeLivePair.test.svelte";

describe("RelativeTime", () => {
  it("renders relative text with an ISO datetime and the absolute time as title", () => {
    render(RelativeTime);

    const el = screen.getByTestId("basic");
    expect(el).toHaveTextContent("5 minutes ago");
    expect(el).toHaveAttribute("datetime", "2026-09-13T11:55:00.000Z");
    // Newer ICU versions put a narrow no-break space before AM/PM, and
    // JavaScriptCore's ICU joins the date and time with " at ".
    expect(
      el.getAttribute("title")?.replace(/\s/g, " ").replace(" at ", ", "),
    ).toBe("Sep 13, 2026, 11:55 AM");
  });

  it.each([
    ["numeric-always", "1 day ago"],
    ["numeric-auto", "yesterday"],
    ["short-style", "5 min. ago"],
    ["slot-fixture", "Updated 5 minutes ago"],
    ["date-object", "5 minutes ago"],
    ["iso-string", "5 minutes ago"],
  ])("renders the %s fixture as %s", (testId, text) => {
    render(RelativeTime);

    expect(screen.getByTestId(testId)).toHaveTextContent(text);
  });

  it.each([
    ["title-options", "9/13/26"],
    ["title-zone-override", "8:55 PM"],
  ])("formats the %s title from titleFormatOptions", (testId, title) => {
    render(RelativeTime);

    // Newer ICU versions put a narrow no-break space before AM/PM.
    expect(
      screen.getByTestId(testId).getAttribute("title")?.replace(/\s/g, " "),
    ).toBe(title);
  });

  it("renders an empty time element with no datetime for an invalid date", () => {
    render(RelativeTime);

    const el = screen.getByTestId("invalid");
    expect(el).not.toHaveAttribute("datetime");
    expect(el).toHaveTextContent("");
  });

  it.each([
    ["basic", "ltr"],
    ["arabic", "rtl"],
    ["slot-fixture", "auto"],
  ])("isolates the %s text with dir=%s", (testId, dir) => {
    render(RelativeTime);

    expect(screen.getByTestId(testId)).toHaveAttribute("dir", dir);
  });

  it("lets a consumer's title override the default absolute time", () => {
    render(RelativeTime);

    expect(screen.getByTestId("custom-title")).toHaveAttribute(
      "title",
      "Custom",
    );
  });

  it.each([
    ["nearest", "in 5 days"],
    ["floor", "in 4 days"],
  ] as const)("rounds the distance with round=%s", (round, text) => {
    const now = Date.parse("2026-09-13T12:00:00Z");
    const date = now + (4 * 24 + 13) * 60 * 60_000;
    render(RelativeTimeLive, { props: { date, now, round } });

    expect(screen.getByTestId("live")).toHaveTextContent(text);
  });

  describe("live", () => {
    const now = Date.parse("2026-09-13T12:00:00Z");

    beforeEach(() => {
      vi.useFakeTimers({ now });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    // Each row waits until 1 ms before the text changes, then 1 ms more.
    it.each([
      ["in 2 minutes", 2 * 60_000, 30_001, "in 1 minute"],
      ["in 3 hours", 3 * 60 * 60_000, 30 * 60_000 + 1, "in 2 hours"],
      ["1 minute ago", -60_000, 30_000, "2 minutes ago"],
      ["in 1 minute", 61_000, 1501, "in 59 seconds"],
      // At midnight, 12 hours from now.
      ["in 2 days", 37 * 60 * 60_000, 12 * 60 * 60_000, "tomorrow"],
    ])(
      "refreshes %s when the text changes",
      async (before, offset, wait, after) => {
        render(RelativeTimeLive, { props: { date: now + offset } });
        const el = screen.getByTestId("live");
        expect(el).toHaveTextContent(before);

        vi.advanceTimersByTime(wait - 1);
        await tick();
        expect(el).toHaveTextContent(before);

        vi.advanceTimersByTime(1);
        await tick();
        expect(el).toHaveTextContent(after);
      },
    );

    it("refreshes on a shared timer and clears it on unmount", async () => {
      const { unmount } = render(RelativeTimeLive, {
        props: { date: now - 30_000 },
      });

      expect(screen.getByTestId("live")).toHaveTextContent("30 seconds ago");
      expect(vi.getTimerCount()).toBe(1);

      vi.advanceTimersByTime(31_000);
      await tick();

      expect(screen.getByTestId("live")).toHaveTextContent("1 minute ago");
      expect(vi.getTimerCount()).toBe(1);

      unmount();
      expect(vi.getTimerCount()).toBe(0);
    });

    it("with minUnit minute, reads now, then counts minutes", async () => {
      render(RelativeTimeLive, {
        props: { date: now - 2_000, minUnit: "minute" },
      });

      expect(screen.getByTestId("live")).toHaveTextContent("now");

      vi.advanceTimersByTime(30_000);
      await tick();
      expect(screen.getByTestId("live")).toHaveTextContent("now");

      vi.advanceTimersByTime(30_000);
      await tick();
      expect(screen.getByTestId("live")).toHaveTextContent("1 minute ago");
    });

    it("switches to the absolute time after absoluteAfter and stops", async () => {
      render(RelativeTimeLive, {
        props: { date: now - 59 * 60_000, absoluteAfter: 60 * 60_000 },
      });

      expect(screen.getByTestId("live")).toHaveTextContent("59 minutes ago");
      expect(vi.getTimerCount()).toBe(1);

      vi.advanceTimersByTime(60_000);
      await tick();

      // Newer ICU versions put a narrow no-break space before AM/PM.
      expect(screen.getByTestId("live").textContent?.replace(/\s/g, " ")).toBe(
        "11:01 AM",
      );
      expect(vi.getTimerCount()).toBe(0);
    });

    it.each([
      ["live is false", { live: false }],
      ["now is set", { now }],
    ])("runs no timer when %s", (_, props) => {
      render(RelativeTimeLive, { props: { date: now - 30_000, ...props } });

      expect(vi.getTimerCount()).toBe(0);
    });

    it("clears the timer when live turns false", async () => {
      const { rerender } = render(RelativeTimeLive, {
        props: { date: now - 30_000 },
      });
      expect(vi.getTimerCount()).toBe(1);

      await rerender({ live: false });

      expect(vi.getTimerCount()).toBe(0);
    });

    it.each([
      [
        "date changes",
        { date: now - 3 * 60 * 60_000 },
        30 * 60_000,
        { date: now + 30 * 60_000 - 10_000 },
        "10 seconds ago",
      ],
      [
        "live turns on",
        { date: now - 60_000, live: false },
        10 * 60_000,
        { live: true },
        "11 minutes ago",
      ],
      [
        "now is removed",
        { date: now - 60_000, now },
        10 * 60_000,
        { now: undefined },
        "11 minutes ago",
      ],
    ])(
      "re-reads the clock when %s between ticks",
      async (_, props, elapsed, next, text) => {
        const { rerender } = render(RelativeTimeLive, { props });

        vi.advanceTimersByTime(elapsed);
        await rerender(next);

        expect(screen.getByTestId("live")).toHaveTextContent(text);
      },
    );

    it("shares one timer across instances", () => {
      const { unmount } = render(RelativeTimeLivePair, {
        props: { dateA: now - 30_000, dateB: now - 20_000 },
      });

      expect(vi.getTimerCount()).toBe(1);

      unmount();
      expect(vi.getTimerCount()).toBe(0);
    });
  });

  describe("formatter cache", () => {
    const OriginalRelativeTimeFormat = Intl.RelativeTimeFormat;

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("reuses a single Intl.RelativeTimeFormat instance for identical locale and options", () => {
      class MockRelativeTimeFormat extends OriginalRelativeTimeFormat {}
      const spy = vi
        .spyOn(Intl, "RelativeTimeFormat")
        // `bun:test` types a spy on a constructor that can't be called
        // without `new` as `never`.
        .mockImplementation(MockRelativeTimeFormat as never);

      render(RelativeTime);

      const calls = (spy.mock.calls as unknown[][]).filter(
        ([locale]) => locale === "sv",
      );
      expect(calls.length).toBeLessThanOrEqual(1);
    });
  });
});
