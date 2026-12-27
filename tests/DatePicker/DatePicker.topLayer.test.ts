import { render } from "@testing-library/svelte";
import { positionCalendarFixed } from "../../src/DatePicker/date-picker-top-layer.js";
import { user } from "../utils/user";
import DatePickerHost from "./DatePickerHost.test.svelte";
import { clickNextMonth, openCalendar } from "./helpers";

describe("DatePicker inside a top-layer dialog", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("registers a passive capture scroll listener and repositions once per frame", async () => {
    const add = vi.spyOn(window, "addEventListener");
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) =>
      frames.push(callback),
    );

    render(DatePickerHost);
    await openCalendar();

    const scrollCall = add.mock.calls.find(([type]) => type === "scroll");
    expect(scrollCall?.[2]).toEqual({ capture: true, passive: true });
    // Pooled listeners are shared per `(type, options)`, so scroll and
    // resize don't share one function reference.
    const resizeCall = add.mock.calls.find(
      ([type, , options]) =>
        type === "resize" &&
        typeof options === "object" &&
        options?.passive === true &&
        !("capture" in options),
    );
    expect(resizeCall?.[2]).toEqual({ passive: true });

    // Several scroll events in one frame schedule a single reposition.
    frames.length = 0;
    window.dispatchEvent(new Event("scroll"));
    window.dispatchEvent(new Event("scroll"));
    window.dispatchEvent(new Event("scroll"));
    expect(frames).toHaveLength(1);
  });
});

describe("DatePicker in a dialog", () => {
  it("appends the calendar into the dialog", async () => {
    render(DatePickerHost);

    const calendar = await openCalendar();

    expect(calendar.parentElement).toBe(document.querySelector("dialog"));
  });
});

describe("DatePicker inside Popover", () => {
  it("does not close the popover when a portaled calendar's month-nav arrow is clicked", async () => {
    const onClose = vi.fn();
    render(DatePickerHost, { props: { container: "popover", onClose } });

    const calendar = await openCalendar();
    const popover = document.querySelector(".bx--popover");
    expect(popover?.contains(calendar)).toBe(false);

    await clickNextMonth(calendar);

    expect(onClose).not.toHaveBeenCalled();
  });

  it("still closes the popover for a genuine outside click", async () => {
    const onClose = vi.fn();
    render(DatePickerHost, { props: { container: "popover", onClose } });

    await openCalendar();

    await user.click(document.body);

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

/**
 * Reproduces the scrollbar-gutter regression: `window.innerWidth` includes the
 * reserved scrollbar gutter, while `getBoundingClientRect()` (used for the
 * input bounds) is relative to the layout viewport, which excludes it. Mixing
 * the two mis-fires the right-align decision and overhangs the calendar past
 * the real right edge by the gutter width.
 */
describe("positionCalendarFixed", () => {
  const stubClientWidth = (value: number) => {
    Object.defineProperty(document.documentElement, "clientWidth", {
      configurable: true,
      value,
    });
  };

  /** Places a 288px wide calendar at an input and returns its style. */
  function place({
    left,
    right,
    top = 100,
    height = 0,
    rtl = false,
  }: {
    left: number;
    right: number;
    top?: number;
    height?: number;
    rtl?: boolean;
  }) {
    const input = {
      getBoundingClientRect: () => ({ top, bottom: top + 32, left, right }),
      offsetHeight: 32,
    } as unknown as HTMLInputElement;
    const calendarContainer = document.createElement("div");
    const content = document.createElement("div");
    calendarContainer.appendChild(content);
    Object.defineProperty(calendarContainer, "offsetWidth", { value: 288 });
    Object.defineProperty(content, "offsetHeight", { value: height });
    positionCalendarFixed(
      {
        calendarContainer,
        _positionElement: input,
        ...(rtl && { config: { rtl: () => true } }),
      },
      input,
    );
    return calendarContainer.style;
  }

  afterEach(() => {
    Object.defineProperty(document.documentElement, "clientWidth", {
      configurable: true,
      value: undefined,
    });
  });

  it("right-aligns to the input using the layout viewport width, not window.innerWidth", () => {
    // Right-docked dialog, `scrollbar-gutter: stable` on :root, viewport 1429px.
    window.innerWidth = 1429;
    stubClientWidth(1414); // 15px gutter reserved

    const style = place({ left: 1141, right: 1348 });

    expect(style.left).toBe("auto");
    // viewportWidth (1414) - inputBounds.right (1348) = 66, not
    // innerWidth (1429) - 1348 = 81, which would overhang the dialog.
    expect(style.right).toBe("66px");
  });

  it("falls back to left-align when there's no scrollbar gutter to mask", () => {
    window.innerWidth = 1414;
    stubClientWidth(1414);

    const style = place({ left: 100, right: 200 });

    expect(style.left).toBe("100px");
    expect(style.right).toBe("auto");
  });

  it("flips above the input when there is no room below", () => {
    window.innerHeight = 500;
    stubClientWidth(1414);

    const style = place({ left: 100, right: 200, top: 450, height: 300 });

    // input top (450) - calendar height (300) - 2px gap
    expect(style.top).toBe("148px");
  });

  describe("right to left", () => {
    beforeEach(() => {
      window.innerHeight = 800;
      stubClientWidth(1000);
    });

    it("opens at the input's right edge", () => {
      const style = place({ left: 500, right: 700, rtl: true });
      expect([style.left, style.right]).toEqual(["auto", "300px"]);
    });

    it("lines up with the input's left edge when the right one would push it out of view", () => {
      const style = place({ left: 8, right: 128, rtl: true });
      expect([style.left, style.right]).toEqual(["8px", "auto"]);
    });
  });
});
