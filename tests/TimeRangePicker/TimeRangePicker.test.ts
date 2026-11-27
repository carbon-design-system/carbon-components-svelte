import { render, screen, waitFor, within } from "@testing-library/svelte";
import TimeRangePickerField from "carbon-components-svelte/TimeRangePicker/TimeRangePicker.svelte";
import { tick } from "svelte";
import FieldHost from "../form-field-contract/fixtures/FieldHost.test.svelte";
import { nextFrame } from "../utils/next-frame";
import { user } from "../utils/user";
import TimeRangePicker from "./TimeRangePicker.test.svelte";

const renderPicker = (props: Record<string, unknown> = {}) =>
  render(TimeRangePicker, { props });
const trigger = () => screen.getByRole("button", { name: /Time range/ });
const dialog = () => screen.getByRole("dialog", { name: "Time range" });
const value = () => screen.getByTestId("value").textContent;

async function openPanel() {
  await user.click(trigger());
  await nextFrame();
}

describe("TimeRangePicker", () => {
  describe("trigger", () => {
    it("names a quick range", () => {
      renderPicker();
      expect(trigger()).toHaveTextContent("Time range Last 15 minutes");
    });

    it("writes an absolute range in the time zone", () => {
      renderPicker({
        value: {
          from: "2026-11-06T14:00:00.000Z",
          to: "2026-11-06T17:30:00.000Z",
        },
      });
      expect(trigger()).toHaveTextContent("Nov 6, 9:00 AM – 12:30 PM (UTC−5)");
    });

    it("names a rolling range that is not a quick range, and a calendar one", () => {
      const { unmount } = renderPicker({
        value: { from: "now-90m", to: "now" },
      });
      expect(trigger()).toHaveTextContent("Last 90 minutes");
      unmount();
      renderPicker({ value: { from: "now-1w/w", to: "now-1w/w" } });
      expect(trigger()).toHaveTextContent("Previous week");
    });

    it("leaves the text to rangeText", () => {
      renderPicker({
        extra: {
          rangeText: (range: { from: string }) => `custom ${range.from}`,
        },
      });
      expect(trigger()).toHaveTextContent("custom now-15m");
    });
  });

  it.each([
    ["the fluid prop", true, false],
    ["a FluidForm", undefined, true],
  ])("shows its label with %s", (_, fluid, inFluidForm) => {
    const fieldProps = { labelText: "Time range" };
    const { unmount } = render(FieldHost, {
      props: { component: TimeRangePickerField, fieldProps },
    });
    expect(screen.getByText("Time range")).toHaveClass("bx--visually-hidden");
    unmount();
    render(FieldHost, {
      props: {
        component: TimeRangePickerField,
        fieldProps: { ...fieldProps, fluid },
        inFluidForm,
      },
    });
    expect(screen.getByText("Time range")).not.toHaveClass(
      "bx--visually-hidden",
    );
  });

  describe("quick ranges", () => {
    it("applies a quick range, keeps it relative and closes", async () => {
      const onChange = vi.fn();
      renderPicker({ onChange });
      await openPanel();
      await user.click(screen.getByRole("button", { name: "Last hour" }));
      expect(value()).toBe("now-1h..now");
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange.mock.calls[0][0]).toMatchObject({
        trigger: "preset",
        value: { from: "now-1h", to: "now" },
        timeZone: "America/New_York",
        start: new Date("2026-11-06T16:30:00.000Z"),
        end: new Date("2026-11-06T17:30:00.000Z"),
      });
      expect(trigger()).toHaveAttribute("aria-expanded", "false");
      expect(trigger()).toHaveFocus();
    });

    it("announces the applied range", async () => {
      renderPicker();
      await openPanel();
      await user.click(screen.getByRole("button", { name: "Last hour" }));
      await waitFor(() => {
        expect(screen.getByRole("status")).toHaveTextContent(
          "Time range set to Last hour",
        );
      });
    });

    it("keeps the value and the panel when change is canceled", async () => {
      const onChange = vi.fn();
      renderPicker({ onChange, cancelChange: true });
      await openPanel();
      await user.click(screen.getByRole("button", { name: "Last hour" }));
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(value()).toBe("now-15m..now");
      expect(trigger()).toHaveAttribute("aria-expanded", "true");
    });

    it("marks the current range", async () => {
      renderPicker();
      await openPanel();
      expect(
        screen.getByRole("button", { name: "Last 15 minutes" }),
      ).toHaveAttribute("aria-pressed", "true");
      expect(screen.getByRole("button", { name: "Last hour" })).toHaveAttribute(
        "aria-pressed",
        "false",
      );
    });
  });

  describe("keyboard", () => {
    it("opens with ArrowDown, lands on the current range and moves with the arrows", async () => {
      renderPicker();
      trigger().focus();
      await user.keyboard("{ArrowDown}");
      await nextFrame();
      expect(trigger()).toHaveAttribute("aria-expanded", "true");
      const current = screen.getByRole("button", { name: "Last 15 minutes" });
      expect(current).toHaveFocus();
      await user.keyboard("{ArrowDown}");
      expect(screen.getByRole("button", { name: "Last hour" })).toHaveFocus();
      await user.keyboard("{End}");
      expect(
        screen.getByRole("button", { name: "Last 30 days" }),
      ).toHaveFocus();
      await user.keyboard("{Home}");
      expect(
        screen.getByRole("button", { name: "Last 5 minutes" }),
      ).toHaveFocus();
    });

    it("keeps the quick ranges to one tab stop", async () => {
      renderPicker();
      await openPanel();
      const quick = dialog().querySelector<HTMLElement>(
        ".bx--time-range-picker__quick",
      );
      const stops = within(quick as HTMLElement)
        .getAllByRole("button")
        .filter((button) => button.getAttribute("tabindex") === "0");
      expect(stops.map((button) => button.textContent?.trim())).toEqual([
        "Last 15 minutes",
      ]);
    });

    it("applies the focused quick range with Enter", async () => {
      renderPicker();
      trigger().focus();
      await user.keyboard("{ArrowDown}");
      await nextFrame();
      await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
      expect(value()).toBe("now-6h..now");
      expect(trigger()).toHaveFocus();
    });

    it("closes with Escape and returns focus to the trigger", async () => {
      renderPicker();
      await openPanel();
      await user.keyboard("{Tab}");
      await user.keyboard("{Escape}");
      expect(trigger()).toHaveAttribute("aria-expanded", "false");
      expect(trigger()).toHaveFocus();
      expect(value()).toBe("now-15m..now");
    });

    it("closes when focus leaves, and on an outside click", async () => {
      renderPicker();
      await openPanel();
      await user.click(screen.getByTestId("outside"));
      expect(trigger()).toHaveAttribute("aria-expanded", "false");
    });
  });

  describe("typed range", () => {
    it("applies typed expressions and keeps them relative", async () => {
      const onChange = vi.fn();
      renderPicker({ onChange });
      await openPanel();
      const from = screen.getByLabelText("From");
      await user.clear(from);
      await user.type(from, "now-2h/h");
      const to = screen.getByLabelText("To");
      await user.clear(to);
      await user.type(to, "now-1h");
      await user.click(screen.getByRole("button", { name: "Apply" }));
      expect(value()).toBe("now-2h/h..now-1h");
      expect(onChange.mock.calls[0][0]).toMatchObject({ trigger: "apply" });
      expect(trigger()).toHaveTextContent("now-2h/h – now-1h");
    });

    it("expands 'last 90 minutes' into both fields", async () => {
      renderPicker();
      await openPanel();
      const from = screen.getByLabelText("From");
      await user.clear(from);
      await user.type(from, "last 90 minutes");
      await user.tab();
      expect(from).toHaveValue("now-90m");
      expect(screen.getByLabelText("To")).toHaveValue("now");
      await user.keyboard("{Enter}");
      expect(value()).toBe("now-90m..now");
    });

    it("applies with Enter from a field", async () => {
      renderPicker();
      await openPanel();
      const to = screen.getByLabelText("To");
      await user.clear(to);
      await user.type(to, "now+1h{Enter}");
      expect(value()).toBe("now-15m..now+1h");
    });

    it("explains an expression that does not read once the field is left", async () => {
      renderPicker();
      await openPanel();
      const from = screen.getByLabelText("From");
      await user.clear(from);
      await user.type(from, "now-");
      expect(screen.queryByText(/Enter a start/)).toBeNull();
      await user.tab();
      expect(screen.getByText(/Enter a start such as now-2h/)).toBeVisible();
      await user.click(screen.getByRole("button", { name: "Apply" }));
      expect(value()).toBe("now-15m..now");
      expect(trigger()).toHaveAttribute("aria-expanded", "true");
      expect(from).toHaveFocus();
    });

    it("refuses an end before the start", async () => {
      renderPicker();
      await openPanel();
      const to = screen.getByLabelText("To");
      await user.clear(to);
      await user.type(to, "now-1h");
      expect(
        screen.getByText("The end must be after the start."),
      ).toBeVisible();
      await user.click(screen.getByRole("button", { name: "Apply" }));
      expect(value()).toBe("now-15m..now");
      expect(to).toHaveFocus();
    });

    it("holds a range to maxRange and min, which can be bounds", async () => {
      renderPicker({ extra: { maxRange: "1h", min: "now-30d" } });
      await openPanel();
      const from = screen.getByLabelText("From");
      await user.clear(from);
      await user.type(from, "now-2h");
      expect(
        screen.getByText("The range is longer than it can be."),
      ).toBeVisible();
      await user.clear(from);
      await user.type(from, "now-45d");
      await user.tab();
      expect(
        screen.getByText("The start is earlier than this range can go."),
      ).toBeVisible();
    });

    it("stores an absolute bound as an instant in the zone", async () => {
      renderPicker();
      await openPanel();
      const from = screen.getByLabelText("From");
      await user.clear(from);
      await user.type(from, "2026-11-06 09:00");
      const to = screen.getByLabelText("To");
      await user.clear(to);
      await user.type(to, "2026-11-06 12:30");
      await user.click(screen.getByRole("button", { name: "Apply" }));
      expect(value()).toBe(
        "2026-11-06T14:00:00.000Z..2026-11-06T17:30:00.000Z",
      );
    });
  });

  describe("instants in the fields", () => {
    const morning = {
      from: "2026-11-06T14:00:00.000Z",
      to: "2026-11-06T17:30:00.000Z",
    };

    async function type(label: string, text: string) {
      await user.clear(screen.getByLabelText(label));
      await user.type(screen.getByLabelText(label), text);
    }

    it("reads a time alone as today's, on either clock", async () => {
      renderPicker();
      await openPanel();
      await type("From", "8:15");
      await type("To", "12:20 pm{Enter}");
      expect(value()).toBe(
        "2026-11-06T13:15:00.000Z..2026-11-06T17:20:00.000Z",
      );
    });

    it("reads a time that falls in the spring-forward gap as the time after it", async () => {
      renderPicker({
        value: {
          from: "2026-03-08T05:00:00.000Z",
          to: "2026-03-08T12:00:00.000Z",
        },
      });
      await openPanel();
      expect(screen.getByLabelText("From")).toHaveValue("2026-03-08 00:00");
      expect(screen.getByLabelText("To")).toHaveValue("2026-03-08 08:00");
      await type("From", "2026-03-08 02:30{Enter}");
      // 02:30 never happens in New York on March 8, so it is 03:30 EDT.
      expect(value()).toBe(
        "2026-03-08T07:30:00.000Z..2026-03-08T12:00:00.000Z",
      );
    });

    it("keeps the milliseconds of an end nobody changed", async () => {
      renderPicker({
        value: {
          from: "2026-11-05T05:00:00.000Z",
          to: "2026-11-06T04:59:59.999Z",
        },
      });
      await openPanel();
      await type("From", "2026-11-05 06:00{Enter}");
      expect(value()).toBe(
        "2026-11-05T11:00:00.000Z..2026-11-06T04:59:59.999Z",
      );
    });

    it("keeps the instants when the time zone changes", async () => {
      renderPicker({ value: morning });
      await openPanel();
      expect(dialog()).toHaveTextContent("Times are in New York, UTC−5.");
      await user.click(screen.getByRole("button", { name: "Change" }));
      const zone = screen.getByRole("combobox", { name: "Time zone" });
      expect(zone).toHaveFocus();
      await user.type(zone, "berlin{Enter}");
      expect(screen.getByLabelText("From")).toHaveValue("2026-11-06 15:00");
      expect(screen.getByLabelText("To")).toHaveValue("2026-11-06 18:30");
      await user.click(screen.getByRole("button", { name: "Apply" }));
      expect(value()).toBe(`${morning.from}..${morning.to}`);
      expect(screen.getByTestId("zone")).toHaveTextContent("Europe/Berlin");
      expect(trigger()).toHaveTextContent("Nov 6, 3:00 PM – 6:30 PM (UTC+1)");
    });

    it("lists only the zones it is given", async () => {
      renderPicker({ extra: { timeZones: ["Asia/Kolkata", "Europe/Berlin"] } });
      await openPanel();
      await user.click(screen.getByRole("button", { name: "Change" }));
      await user.clear(screen.getByRole("combobox", { name: "Time zone" }));
      await user.keyboard("{ArrowDown}");
      expect(screen.getAllByRole("option")).toHaveLength(2);
    });
  });

  describe("stepping", () => {
    const stepping = { stepping: true };

    it("steps back by half and freezes a relative range", async () => {
      const onChange = vi.fn();
      renderPicker({ extra: stepping, onChange });
      await user.click(screen.getByRole("button", { name: "Back" }));
      expect(value()).toBe(
        "2026-11-06T17:07:30.000Z..2026-11-06T17:22:30.000Z",
      );
      expect(onChange.mock.calls[0][0]).toMatchObject({ trigger: "step" });
      expect(screen.getByRole("status")).toHaveTextContent(
        "Time range set to Nov 6, 12:07",
      );
    });

    it("steps forward until now, then follows the clock and keeps the focus", async () => {
      renderPicker({ extra: stepping });
      await user.click(screen.getByRole("button", { name: "Back" }));
      const forward = screen.getByRole("button", { name: "Forward" });
      expect(forward).not.toHaveAttribute("aria-disabled");
      await user.click(forward);
      expect(value()).toBe("now-15m..now");
      expect(forward).toHaveAttribute("aria-disabled", "true");
      expect(forward).toHaveFocus();
      await user.click(forward);
      expect(value()).toBe("now-15m..now");
    });

    it("zooms out, keeping a trailing range relative", async () => {
      renderPicker({ extra: stepping });
      await user.click(screen.getByRole("button", { name: "Zoom out" }));
      expect(value()).toBe("now-30m..now");
    });

    it("stops stepping at min and zooming at maxRange", () => {
      renderPicker({
        extra: {
          ...stepping,
          min: "2026-11-06T17:10:00.000Z",
          maxRange: "20m",
        },
      });
      for (const name of ["Back", "Zoom out"]) {
        expect(screen.getByRole("button", { name })).toHaveAttribute(
          "aria-disabled",
          "true",
        );
      }
    });

    it("steps Today to Yesterday by the calendar", async () => {
      renderPicker({
        extra: { ...stepping, now: "2026-03-09T16:00:00Z" },
        value: { from: "now/d", to: "now/d" },
      });
      await user.click(screen.getByRole("button", { name: "Back" }));
      expect(value()).toBe(
        "2026-03-08T05:00:00.000Z..2026-03-09T03:59:59.999Z",
      );
      await user.click(screen.getByRole("button", { name: "Forward" }));
      expect(value()).toBe("now/d..now/d");
    });
  });

  describe("refresh", () => {
    afterEach(() => {
      vi.useRealTimers();
      Object.defineProperty(document, "hidden", {
        value: false,
        configurable: true,
      });
    });

    const hide = (hidden: boolean) => {
      Object.defineProperty(document, "hidden", {
        value: hidden,
        configurable: true,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    };

    it("emits a refresh on the interval, with the range read again each time", async () => {
      vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
      vi.setSystemTime(new Date("2026-11-06T17:30:00Z"));
      const onRefresh = vi.fn();
      renderPicker({
        extra: { refresh: "auto", now: undefined },
        refreshInterval: 30,
        onRefresh,
      });
      await tick();
      expect(onRefresh).not.toHaveBeenCalled();
      vi.advanceTimersByTime(30_000);
      vi.advanceTimersByTime(30_000);
      expect(onRefresh).toHaveBeenCalledTimes(2);
      const [first, second] = onRefresh.mock.calls.map(([detail]) => detail);
      expect(first.trigger).toBe("interval");
      expect(first.end.toISOString()).toBe("2026-11-06T17:30:30.000Z");
      expect(second.end.toISOString()).toBe("2026-11-06T17:31:00.000Z");
      expect(second.start.toISOString()).toBe("2026-11-06T17:16:00.000Z");
      expect(second.value).toEqual({ from: "now-15m", to: "now" });
    });

    it("pauses while the tab is hidden and catches up once on return", async () => {
      vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
      vi.setSystemTime(new Date("2026-11-06T17:30:00Z"));
      const onRefresh = vi.fn();
      renderPicker({
        extra: { refresh: "auto", now: undefined },
        refreshInterval: 10,
        onRefresh,
      });
      await tick();
      vi.advanceTimersByTime(10_000);
      expect(onRefresh).toHaveBeenCalledTimes(1);
      hide(true);
      vi.advanceTimersByTime(120_000);
      expect(onRefresh).toHaveBeenCalledTimes(1);
      hide(false);
      expect(onRefresh).toHaveBeenCalledTimes(2);
      expect(onRefresh.mock.calls[1][0].trigger).toBe("visible");
      vi.advanceTimersByTime(10_000);
      expect(onRefresh).toHaveBeenCalledTimes(3);
    });

    it("does not catch up when the tab returns before the next tick", async () => {
      vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
      vi.setSystemTime(new Date("2026-11-06T17:30:00Z"));
      const onRefresh = vi.fn();
      renderPicker({
        extra: { refresh: "auto", now: undefined },
        refreshInterval: 60,
        onRefresh,
      });
      await tick();
      hide(true);
      vi.advanceTimersByTime(5_000);
      hide(false);
      expect(onRefresh).not.toHaveBeenCalled();
    });

    it("chooses the interval in its menu, which also refreshes now", async () => {
      const onRefresh = vi.fn();
      renderPicker({ extra: { refresh: "auto" }, onRefresh });
      const every = () => screen.getByRole("button", { name: /^Refresh/ });
      expect(every()).toHaveTextContent("Off");
      await user.click(every());
      await user.click(
        screen.getByRole("menuitemradio", { name: "10 seconds" }),
      );
      expect(screen.getByTestId("interval")).toHaveTextContent("10");
      expect(every()).toHaveTextContent("10 sec");
      await user.click(every());
      expect(
        screen.getByRole("menuitemradio", { name: "10 seconds" }),
      ).toBeChecked();
      await user.click(screen.getByRole("menuitem", { name: "Refresh now" }));
      expect(onRefresh).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ trigger: "button" }),
      );
    });

    it("pauses for a range in the past, and goes on when it reaches now", async () => {
      vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
      vi.setSystemTime(new Date("2026-11-06T17:30:00Z"));
      const onRefresh = vi.fn();
      renderPicker({
        extra: { refresh: "auto", stepping: true, now: undefined },
        refreshInterval: 10,
        onRefresh,
      });
      screen.getByRole("button", { name: "Back" }).click();
      await tick();
      expect(
        screen.getByRole("button", { name: /^Refresh/ }),
      ).toHaveTextContent("Paused");
      vi.advanceTimersByTime(60_000);
      expect(onRefresh).not.toHaveBeenCalled();
      expect(screen.getByTestId("interval")).toHaveTextContent("10");

      screen.getByRole("button", { name: "Forward" }).click();
      await tick();
      screen.getByRole("button", { name: "Forward" }).click();
      await tick();
      vi.advanceTimersByTime(10_000);
      expect(onRefresh).toHaveBeenCalledTimes(1);
    });

    it("refreshes from the button", async () => {
      const onRefresh = vi.fn();
      renderPicker({ extra: { refresh: "button" }, onRefresh });
      await user.click(screen.getByRole("button", { name: "Refresh" }));
      expect(onRefresh.mock.calls[0][0]).toMatchObject({
        trigger: "button",
        end: new Date("2026-11-06T17:30:00.000Z"),
      });
    });

    it("has no refresh controls by default", () => {
      renderPicker();
      expect(screen.queryByRole("button", { name: "Refresh" })).toBeNull();
    });
  });

  describe("limits and state", () => {
    it("does not open when disabled", async () => {
      renderPicker({ extra: { disabled: true, stepping: true } });
      expect(trigger()).toBeDisabled();
      await user.click(trigger());
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(screen.getByRole("button", { name: "Zoom out" })).toBeDisabled();
    });

    it("builds the panel when it first opens, and dispatches open and close", async () => {
      const onOpen = vi.fn();
      const onClose = vi.fn();
      renderPicker({ onOpen, onClose });
      expect(screen.queryByRole("dialog")).toBeNull();
      await openPanel();
      expect(dialog()).toBeVisible();
      expect(onOpen).toHaveBeenCalledTimes(1);
      await user.keyboard("{Escape}");
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("lets the app translate the text", async () => {
      renderPicker({
        extra: {
          translateWithId: (id: string) =>
            id === "apply" ? "Anwenden" : undefined,
        },
      });
      await openPanel();
      expect(
        screen.getByRole("button", { name: "Anwenden" }),
      ).toBeInTheDocument();
      expect(screen.getByText("From and to")).toBeInTheDocument();
    });
  });
});
