import { render, screen } from "@testing-library/svelte";
import type { MotionValue } from "../../src/motion/context.js";
import type { TransitionProp } from "../../src/motion/resolve-transition.js";
import { type FadeParams } from "../../src/motion/transitions.js";
import {
  advance,
  FRAME,
  setupUser,
  stubReducedMotion,
  useTransitionClock,
} from "../utils/transition-clock";
import TooltipTransition from "./TooltipTransition.test.svelte";

const DURATION = 40;
/** The fixture's `TooltipGroup` enter and leave delay. */
const GROUP_DELAY = 20;
const content = (name = "") => screen.queryByTestId(`content${name}`);

useTransitionClock();

/** Render the tooltip open, and let a Svelte 5 entrance finish. */
async function openTooltip(props: {
  portalTooltip: boolean;
  transition?: TransitionProp<FadeParams>;
  motionTooltip?: MotionValue;
  onOutroEnd?: (name: string) => void;
}) {
  const view = render(TooltipTransition, { ...props, open: true });
  expect(content()).toBeInTheDocument();
  await advance(DURATION * 4);
  return view;
}

describe.each([
  ["in place", false],
  ["in a portal", true],
] as const)("transition prop %s", (_, portalTooltip) => {
  it("removes the tooltip at once on close when unset", async () => {
    const { rerender } = await openTooltip({ portalTooltip });

    await rerender({ open: false });

    expect(content()).not.toBeInTheDocument();
  });

  it("fades out with the tooltip role from Motion", async () => {
    const { rerender } = await openTooltip({
      portalTooltip,
      motionTooltip: { duration: DURATION },
    });

    await rerender({ open: false });
    expect(content()).toBeInTheDocument();
    await advance(DURATION + FRAME * 2);
    expect(content()).not.toBeInTheDocument();
  });

  it("fades out before removing, then fires outroend", async () => {
    const onOutroEnd = vi.fn();
    const { rerender } = await openTooltip({
      portalTooltip,
      transition: { duration: DURATION },
      onOutroEnd,
    });

    await rerender({ open: false });
    expect(content()).toBeInTheDocument();
    expect(onOutroEnd).not.toHaveBeenCalled();

    await advance(DURATION + FRAME * 2);
    expect(content()).not.toBeInTheDocument();
    expect(onOutroEnd).toHaveBeenCalledTimes(1);
  });

  it("opens again from a half-played exit", async () => {
    const onOutroEnd = vi.fn();
    const { rerender } = await openTooltip({
      portalTooltip,
      transition: { duration: DURATION * 4 },
      onOutroEnd,
    });

    await rerender({ open: false });
    await advance(DURATION);
    await rerender({ open: true });
    await advance(DURATION * 8);

    expect(content()).toBeInTheDocument();
    expect(onOutroEnd).not.toHaveBeenCalled();
  });

  it("removes the tooltip without waiting under reduced motion", async () => {
    stubReducedMotion(true);
    const onOutroEnd = vi.fn();
    const { rerender } = await openTooltip({
      portalTooltip,
      transition: { duration: 10_000 },
      onOutroEnd,
    });

    await rerender({ open: false });
    await advance(FRAME * 2);

    expect(content()).not.toBeInTheDocument();
    expect(onOutroEnd).toHaveBeenCalledTimes(1);
  });

  it("tears down cleanly when unmounted mid-exit", async () => {
    const onOutroEnd = vi.fn();
    const errors: unknown[] = [];
    const onError = (event: ErrorEvent) => errors.push(event.error);
    window.addEventListener("error", onError);

    const { rerender, unmount } = await openTooltip({
      portalTooltip,
      transition: { duration: DURATION * 2 },
      onOutroEnd,
    });
    await rerender({ open: false });
    expect(content()).toBeInTheDocument();

    unmount();
    await advance(DURATION * 5);
    window.removeEventListener("error", onError);

    expect(content()).not.toBeInTheDocument();
    expect(errors).toEqual([]);
  });
});

describe("in a TooltipGroup", () => {
  const trigger = (name: string) => screen.getByRole("button", { name });

  const user = setupUser();

  const hover = (name: string) => user.hover(trigger(name));
  const unhover = (name: string) => user.unhover(trigger(name));
  /** Long enough for the leave delay and a default-length fade out. */
  const closeTime = GROUP_DELAY + DURATION + FRAME * 2;

  function renderGroup(duration = DURATION) {
    const onIntroStart = vi.fn();
    const onOutroEnd = vi.fn();
    render(TooltipTransition, {
      kind: "group",
      portalTooltip: false,
      transition: { duration },
      onIntroStart,
      onOutroEnd,
    });
    return { onIntroStart, onOutroEnd };
  }

  it("fades in a tooltip that opens with no neighbor", async () => {
    const { onIntroStart } = renderGroup();

    await hover("A");
    await advance(DURATION);

    expect(content("-a")).toBeInTheDocument();
    expect(onIntroStart).toHaveBeenCalledWith("a");
  });

  it("opens a tooltip with no fade while a neighbor is still open", async () => {
    const { onIntroStart } = renderGroup();
    await hover("A");
    await advance(DURATION * 4);
    expect(content("-a")).toBeInTheDocument();
    onIntroStart.mockClear();

    await unhover("A");
    await hover("B");

    // At once: no enter delay, and no intro.
    expect(content("-b")).toBeInTheDocument();
    await advance(DURATION * 3);
    expect(onIntroStart).not.toHaveBeenCalled();
    expect(content("-a")).not.toBeInTheDocument();
  });

  it("removes the tooltip handed off from at once, and fires outroend", async () => {
    const { onOutroEnd } = renderGroup(DURATION * 10);
    await hover("A");
    await advance(DURATION * 12);
    expect(content("-a")).toBeInTheDocument();

    await unhover("A");
    await hover("B");
    // Well inside the exit fade, which would take 400ms.
    await advance(FRAME * 2);

    expect(content("-a")).not.toBeInTheDocument();
    expect(content("-b")).toBeInTheDocument();
    expect(onOutroEnd).toHaveBeenCalledWith("a");
  });

  it("hides a tooltip already fading out when another takes over", async () => {
    renderGroup(DURATION * 10);
    await hover("A");
    await advance(DURATION * 12);
    await unhover("A");
    // The leave delay passes and the fade starts.
    await advance(DURATION * 2);
    expect(content("-a")).toBeVisible();

    await hover("B");

    expect(content("-b")).toBeInTheDocument();
    expect(content("-a")).not.toBeVisible();
  });

  it("opens a tooltip with no fade within the skip window after another closed", async () => {
    const { onIntroStart } = renderGroup();
    await hover("A");
    await advance(DURATION * 4);
    await unhover("A");
    await advance(closeTime);
    expect(content("-a")).not.toBeInTheDocument();
    onIntroStart.mockClear();

    await hover("B");

    expect(content("-b")).toBeInTheDocument();
    await advance(DURATION * 3);
    expect(onIntroStart).not.toHaveBeenCalled();
  });

  it("fades in again once the skip window has passed", async () => {
    const { onIntroStart } = renderGroup();
    await hover("A");
    await advance(DURATION);
    await unhover("A");
    await advance(closeTime);
    expect(content("-a")).not.toBeInTheDocument();
    await advance(200);
    onIntroStart.mockClear();

    await hover("B");
    await advance(DURATION);

    expect(content("-b")).toBeInTheDocument();
    expect(onIntroStart).toHaveBeenCalledWith("b");
  });

  it("closes the tooltip with no fade after an instant open", async () => {
    const { onOutroEnd } = renderGroup();
    await hover("A");
    await advance(DURATION);
    await unhover("A");
    await advance(closeTime);
    expect(content("-a")).not.toBeInTheDocument();
    await hover("B");
    await advance(DURATION * 3);
    onOutroEnd.mockClear();

    await unhover("B");
    await advance(closeTime);

    expect(content("-b")).not.toBeInTheDocument();
    expect(onOutroEnd).not.toHaveBeenCalled();
  });
});
