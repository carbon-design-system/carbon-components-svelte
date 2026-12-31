import { fireEvent, render, screen, within } from "@testing-library/svelte";
import ActivityLanes from "carbon-components-svelte/viz/ActivityLanes/ActivityLanes.svelte";
import { flushMacrotask } from "../../utils/flush-macrotask";
import { user } from "../../utils/user";
import ActivityLanesTest from "./ActivityLanes.test.svelte";

const at = (time: string) => Date.parse(`2026-12-27T${time}Z`);
const props = {
  label: "Changes to the plan",
  utc: true,
  locale: "en-GB",
  now: at("18:46:20"),
  lanes: [
    { id: "farid", name: "Farid Rahimi" },
    { id: "agent", name: "Agent" },
  ],
  events: [
    {
      id: "emil",
      lane: "agent",
      start: at("18:44:14"),
      text: "Thu 06:00 Emil",
      state: "removed" as const,
      because: "nils",
    },
    {
      id: "nils",
      lane: "farid",
      start: at("18:44:08"),
      text: "Thu 22:00 Nils",
      label: "Thu 22:00 to Nils",
    },
    {
      id: "wednesday",
      lane: "farid",
      start: at("18:45:24"),
      text: "Wed 14:00",
      state: "open" as const,
    },
  ],
};

describe("ActivityLanes", () => {
  it("names each event with a sentence, lane by lane", () => {
    render(ActivityLanes, { props });

    const names = (lane: string) =>
      within(screen.getByRole("list", { name: lane }))
        .getAllByRole("button")
        .map((button) => button.getAttribute("aria-label"));
    expect(names("Farid Rahimi")).toEqual([
      "18:44, Farid Rahimi: Thu 22:00 to Nils",
      "18:45, Farid Rahimi: Wed 14:00, in progress",
    ]);
    expect(names("Agent")).toEqual([
      "18:44, Agent: Thu 06:00 Emil, taken back, because of Thu 22:00 to Nils",
    ]);
  });

  it("draws the line at `now` only inside the domain", async () => {
    const domain = [at("18:44:00"), at("18:46:00")] as const;
    const { container, rerender } = render(ActivityLanes, {
      props: { ...props, domain },
    });
    const line = () => container.querySelector(".bx--viz-lanes__now");
    expect(line()).toBeNull();
    await rerender({ now: at("18:45:00") });
    expect(line()).not.toBeNull();
  });

  it("reads the markers inside the domain with their time", () => {
    const { container } = render(ActivityLanes, {
      props: {
        ...props,
        domain: [at("18:44:00"), at("18:46:00")],
        markers: [
          { x: at("18:46:00"), label: "Plan sent" },
          { x: at("18:45:00") },
          { x: new Date(at("18:44:30")), label: "Shift starts" },
          { x: at("18:46:01"), label: "Too late" },
          { x: Number.NaN, label: "Never" },
        ],
      },
    });

    const names = screen
      .getAllByRole("listitem")
      .filter((item) => !within(item).queryByRole("button"))
      .map((item) => item.textContent);
    expect(names).toEqual(["18:44, Shift starts", "18:46, Plan sent"]);
    expect(container.querySelectorAll(".bx--viz-lanes__marker")).toHaveLength(
      3,
    );
  });

  it("writes the time of the selected event as fine as the ticks", async () => {
    const { container, rerender } = render(ActivityLanes, {
      props: { ...props, selected: "nils" },
    });
    const time = () =>
      container.querySelector(".bx--viz-lanes__moment")?.textContent;

    expect(time()).toBe("18:44:08");
    await rerender({ domain: [at("17:00:00"), at("19:00:00")] });
    expect(time()).toBe("18:44");
    await rerender({ locale: "en-US" });
    // As in the ticks, not "06:44 PM".
    expect(time()).toMatch(/^6:44\sPM$/);
    await rerender({ domain: [at("18:45:00"), at("19:00:00")] });
    expect(time()).toBeUndefined();
  });

  it("picks an event, and lets go of it again", async () => {
    const onselect = vi.fn();
    render(ActivityLanesTest, { props: { ...props, onselect } });
    const nils = screen.getByRole("button", { name: /^18:44, Farid Rahimi/ });

    await user.click(nils);
    expect(nils).toHaveAttribute("aria-pressed", "true");
    expect(onselect).toHaveBeenLastCalledWith(props.events[1]);

    await user.click(nils);
    expect(nils).toHaveAttribute("aria-pressed", "false");
    expect(onselect).toHaveBeenLastCalledWith(null);
  });

  describe("play", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    const steps = (ms: number) => vi.advanceTimersByTimeAsync(ms);
    const picked = () =>
      screen
        .getAllByRole("button")
        .filter((button) => button.getAttribute("aria-pressed") === "true")
        .map((button) => button.textContent?.trim());
    const bar = (name: RegExp) => screen.getByRole("button", { name });
    const playButton = () => screen.getByRole("button", { name: "Play" });

    it("selects the events by their start, then stops at the last", async () => {
      const onselect = vi.fn();
      render(ActivityLanesTest, {
        props: { ...props, playable: true, playInterval: 1000, onselect },
      });

      await fireEvent.click(playButton());
      await steps(0);
      expect(picked()).toEqual(["Thu 22:00 Nils"]);
      await steps(1000);
      expect(picked()).toEqual(["Thu 06:00 Emil"]);
      await steps(1000);
      expect(picked()).toEqual(["Wed 14:00"]);
      expect(screen.getByRole("button", { name: "Pause" })).toBeVisible();
      await steps(1000);
      expect(picked()).toEqual(["Wed 14:00"]);
      expect(onselect).not.toHaveBeenCalled();

      // From the start again.
      await fireEvent.click(playButton());
      await steps(0);
      expect(picked()).toEqual(["Thu 22:00 Nils"]);
    });

    it("goes on after the selected event, and pauses", async () => {
      render(ActivityLanesTest, {
        props: { ...props, playable: true, selected: "nils" },
      });

      await fireEvent.click(playButton());
      await steps(0);
      expect(picked()).toEqual(["Thu 06:00 Emil"]);
      await fireEvent.click(screen.getByRole("button", { name: "Pause" }));
      await steps(5000);
      expect(picked()).toEqual(["Thu 06:00 Emil"]);
    });

    it("keeps the event that is clicked while it plays", async () => {
      const onselect = vi.fn();
      render(ActivityLanesTest, {
        props: { ...props, playable: true, playing: true, onselect },
      });

      await steps(0);
      expect(picked()).toEqual(["Thu 22:00 Nils"]);
      await fireEvent.click(bar(/^18:44, Farid/));
      await steps(5000);
      expect(picked()).toEqual(["Thu 22:00 Nils"]);
      expect(onselect).toHaveBeenCalledOnce();
      expect(onselect).toHaveBeenCalledWith(props.events[1]);
    });

    it("stops at a key in the chart, but not at one that leaves it", async () => {
      render(ActivityLanesTest, {
        props: { ...props, playable: true, playing: true },
      });

      await steps(0);
      const pause = screen.getByRole("button", { name: "Pause" });
      await fireEvent.keyDown(pause, { key: "Tab" });
      await fireEvent.keyDown(pause, { key: "Shift" });
      await steps(1200);
      expect(picked()).toEqual(["Thu 06:00 Emil"]);

      pause.focus();
      await fireEvent.keyDown(pause, { key: "ArrowRight" });
      expect(pause).toHaveFocus();
      await steps(5000);
      expect(picked()).toEqual(["Thu 06:00 Emil"]);
      expect(playButton()).toBeEnabled();
    });

    it("stops at Escape without closing the Modal around it", async () => {
      render(ActivityLanesTest, {
        props: { ...props, playing: true, inModal: true },
      });

      await steps(0);
      const pause = screen.getByRole("button", { name: "Pause" });
      await fireEvent.keyDown(pause, { key: "Escape" });
      expect(playButton()).toBeVisible();
      expect(screen.getByRole("dialog")).toBeVisible();

      await fireEvent.keyDown(playButton(), { key: "Escape" });
      expect(screen.queryByRole("dialog")).toBeNull();
    });

    it("stops when the page selects an event or removes the selected one", async () => {
      const { rerender } = render(ActivityLanesTest, {
        props: { ...props, playing: true },
      });

      await steps(0);
      await rerender({ selected: "wednesday" });
      await steps(5000);
      expect(picked()).toEqual(["Wed 14:00"]);

      await rerender({ selected: undefined, playing: true });
      await steps(0);
      expect(picked()).toEqual(["Thu 22:00 Nils"]);
      await rerender({ events: [props.events[0], props.events[2]] });
      await steps(5000);
      expect(picked()).toEqual([]);
    });

    it("plays only the events inside the domain, and goes back to `false` without any", async () => {
      const { rerender } = render(ActivityLanesTest, {
        props: {
          ...props,
          playable: true,
          playing: true,
          domain: [at("18:44:10"), at("18:44:20")],
        },
      });

      await steps(5000);
      expect(picked()).toEqual(["Thu 06:00 Emil"]);

      await rerender({ events: [], playing: true });
      await steps(0);
      expect(playButton()).toBeDisabled();
    });

    it("puts the tab stop on the event it selected last", async () => {
      render(ActivityLanesTest, { props: { ...props, playable: true } });

      bar(/Wed 14:00/).focus();
      await fireEvent.click(playButton());
      await steps(0);
      expect(bar(/^18:44, Farid/)).toHaveAttribute("tabindex", "0");
      expect(bar(/Wed 14:00/)).toHaveAttribute("tabindex", "-1");
    });
  });

  it("is one tab stop, at the picked event", async () => {
    render(ActivityLanes, { props: { ...props, selected: "wednesday" } });

    await user.tab();
    expect(screen.getByRole("button", { name: /Wed 14:00/ })).toHaveFocus();
    await user.tab();
    expect(document.body).toHaveFocus();
  });

  it("leaves room for the texts of a 12-hour clock", () => {
    const { container } = render(ActivityLanes, {
      props: {
        ...props,
        locale: "en-US",
        domain: [at("18:42:00"), at("18:47:36")],
      },
    });

    const ticks = [
      ...container.querySelectorAll<HTMLElement>(".bx--viz-lanes__tick"),
    ].map((tick) => Number.parseFloat(tick.style.insetInlineStart) * 6.4);
    expect(ticks.length).toBeGreaterThan(1);
    for (const [index, x] of ticks.slice(1).entries()) {
      // "6:42:30 PM"
      expect(x - (ticks[index] ?? 0)).toBeGreaterThan(70);
    }
  });

  it("keeps its width while it is hidden", async () => {
    const callbacks: ResizeObserverCallback[] = [];
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: ResizeObserverCallback) {
          callbacks.push(callback);
        }
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    const { container } = render(ActivityLanes, { props });
    const axis = container.querySelector(".bx--viz-lanes__axis");
    const resize = async (width: number) => {
      const entry = { target: axis, contentRect: { width, height: 32 } };
      callbacks[0]?.([entry as ResizeObserverEntry], {} as ResizeObserver);
      await new Promise(requestAnimationFrame);
      await flushMacrotask();
    };

    await resize(900);
    const links = container.querySelector(".bx--viz-lanes__links");
    expect(links).toHaveAttribute("width", "900");
    await resize(0);
    expect(links).toHaveAttribute("width", "900");
    vi.unstubAllGlobals();
  });

  it("measures the texts of lanes that load after the events", async () => {
    const width = vi
      .spyOn(Element.prototype, "scrollWidth", "get")
      .mockReturnValue(303);
    const { rerender } = render(ActivityLanes, {
      props: { ...props, lanes: [] },
    });

    // The first size of the axis comes a frame later, and measures too.
    await flushMacrotask();
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    await rerender({ lanes: props.lanes });
    // The text and 16px beside it, on an axis of 640px.
    await vi.waitFor(() => {
      expect(
        screen
          .getByRole("button", { name: /Farid.*to Nils$/ })
          .getAttribute("style"),
      ).toContain("inline-size: 50%");
    });
    width.mockRestore();
  });
});
