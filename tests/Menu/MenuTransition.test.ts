import { render, screen } from "@testing-library/svelte";
import type { MotionValue } from "../../src/motion/context.js";
import type { TransitionProp } from "../../src/motion/resolve-transition.js";
import {
  fly as flyExport,
  type FlyParams,
} from "../../src/motion/transitions.js";
import {
  advance,
  FRAME,
  playOut,
  setupUser,
  stubReducedMotion,
  useTransitionClock,
} from "../utils/transition-clock";
import MenuTransition from "./MenuTransition.test.svelte";

vi.mock("../../src/motion/transitions.js", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../../src/motion/transitions.js")>();
  return { ...actual, fly: vi.fn(actual.fly) };
});

const fly = vi.mocked(flyExport);

const DURATION = 40;
const user = setupUser();
const menus = () => screen.queryAllByRole("menu");
const menu = () => screen.queryByRole("menu");
const isInert = (element: Element | null) =>
  (element as (HTMLElement & { inert: boolean }) | null)?.inert;

/** Open the menu, and let a Svelte 5 entrance finish. */
async function openMenu(props: {
  transition?: TransitionProp<FlyParams>;
  direction?: "bottom" | "top" | "left" | "right";
  nested?: boolean;
  motionMenu?: MotionValue;
  onOutroEnd?: () => void;
  onOutroStart?: () => void;
  onIntroStart?: () => void;
  onIntroEnd?: () => void;
}) {
  const view = render(MenuTransition, props);
  await view.rerender({ open: true });
  expect(menu()).toBeInTheDocument();
  await advance(DURATION * 4);
  return view;
}

useTransitionClock();

beforeEach(() => {
  fly.mockClear();
});

describe("Menu transition prop", () => {
  it.each([undefined, false])(
    "removes the menu at once on close when %s",
    async (transition) => {
      const { rerender } = await openMenu({ transition });

      await rerender({ open: false });

      expect(menu()).not.toBeInTheDocument();
      expect(fly).not.toHaveBeenCalled();
    },
  );

  it("true flies the menu out before removing it, then fires outroend", async () => {
    const onOutroEnd = vi.fn();
    const { rerender } = await openMenu({ transition: true, onOutroEnd });

    await rerender({ open: false });
    expect(menu()).toBeInTheDocument();
    expect(onOutroEnd).not.toHaveBeenCalled();

    await playOut();
    expect(menu()).not.toBeInTheDocument();
    expect(onOutroEnd).toHaveBeenCalledTimes(1);
  });

  it("true plays fast01 at 2 px, fading from nothing", async () => {
    await openMenu({ transition: true });

    expect(fly).toHaveBeenCalledWith(
      expect.any(HTMLElement),
      { duration: "fast01", opacity: 0, y: 2 },
      expect.anything(),
    );
  });

  it.each([
    ["bottom", { y: 2 }],
    ["top", { y: -2 }],
    ["right", { x: 2 }],
    ["left", { x: -2 }],
  ] as const)(
    "travels toward the %s side the menu opens on",
    async (direction, offset) => {
      await openMenu({ transition: true, direction });

      expect(fly.mock.calls[0][1]).toEqual({
        duration: "fast01",
        opacity: 0,
        ...offset,
      });
    },
  );

  it("takes the menu role from Motion, and submenus follow", async () => {
    await openMenu({ motionMenu: { duration: DURATION }, nested: true });
    expect(fly.mock.calls[0][1]).toMatchObject({ duration: DURATION });
    fly.mockClear();

    await user.click(screen.getByRole("menuitem", { name: "More" }));
    await advance(FRAME * 2);
    expect(menus()).toHaveLength(2);

    expect(fly.mock.calls[0][1]).toMatchObject({ duration: DURATION });
  });

  it("forwards the intro and outro events", async () => {
    const onIntroStart = vi.fn();
    const onIntroEnd = vi.fn();
    const onOutroStart = vi.fn();
    const onOutroEnd = vi.fn();
    const { rerender } = await openMenu({
      transition: { duration: DURATION },
      onIntroStart,
      onIntroEnd,
      onOutroStart,
      onOutroEnd,
    });
    expect(onIntroStart).toHaveBeenCalledTimes(1);
    expect(onIntroEnd).toHaveBeenCalledTimes(1);

    await rerender({ open: false });
    await advance(FRAME);
    expect(onOutroStart).toHaveBeenCalledTimes(1);
    expect(onOutroEnd).not.toHaveBeenCalled();
    await advance(DURATION + FRAME * 2);
    expect(onOutroEnd).toHaveBeenCalledTimes(1);
  });

  it("removes the menu without waiting under reduced motion, and still fires outroend", async () => {
    stubReducedMotion(true);
    const onOutroEnd = vi.fn();
    const { rerender } = await openMenu({
      transition: { duration: 10_000 },
      onOutroEnd,
    });

    await rerender({ open: false });

    await advance(FRAME * 2);
    expect(menu()).not.toBeInTheDocument();
    expect(onOutroEnd).toHaveBeenCalledTimes(1);
  });

  it("keeps the open styling and takes no input while it leaves", async () => {
    const { rerender } = await openMenu({
      transition: { duration: DURATION * 4 },
    });
    expect(isInert(menu())).toBeFalsy();

    await rerender({ open: false });

    expect(menu()).toHaveClass("bx--menu--open");
    await advance(FRAME);
    expect(isInert(menu())).toBe(true);
  });

  it("returns focus to the trigger at once on Escape, before the exit ends", async () => {
    await openMenu({ transition: { duration: DURATION * 4 } });
    expect(screen.getByRole("menuitem", { name: "First" })).toHaveFocus();

    await user.keyboard("{Escape}");

    expect(screen.getByRole("button", { name: "Trigger" })).toHaveFocus();
    expect(menu()).toBeInTheDocument();
    await advance(FRAME);
    expect(isInert(menu())).toBe(true);
    await advance(DURATION * 4 + FRAME * 2);
    expect(menu()).not.toBeInTheDocument();
  });

  it("reopening during the exit brings the same menu back live", async () => {
    const onOutroEnd = vi.fn();
    const { rerender } = await openMenu({
      transition: { duration: DURATION * 4 },
      onOutroEnd,
    });

    await rerender({ open: false });
    const leaving = menu();
    await rerender({ open: true });
    await advance(DURATION * 8);

    expect(menu()).toBe(leaving);
    expect(isInert(menu())).toBe(false);
    expect(onOutroEnd).not.toHaveBeenCalled();
  });

  it("closing a parent plays one exit for the whole tree, not one per submenu", async () => {
    const onOutroEnd = vi.fn();
    const { rerender } = await openMenu({
      transition: { duration: DURATION * 2 },
      nested: true,
      onOutroEnd,
    });
    await user.click(screen.getByRole("menuitem", { name: "More" }));
    await advance(FRAME * 2);
    expect(menus()).toHaveLength(2);
    await advance(DURATION * 4);

    await rerender({ open: false });
    expect(menus()).toHaveLength(2);
    await advance(DURATION * 2 + FRAME * 2);
    expect(onOutroEnd).toHaveBeenCalledTimes(1);

    // The submenu leaves with its parent: nothing is left to animate.
    expect(menus()).toHaveLength(0);
    await advance(DURATION * 4);
    expect(onOutroEnd).toHaveBeenCalledTimes(1);
  });

  it("a submenu animates like its parent", async () => {
    await openMenu({ transition: { duration: DURATION }, nested: true });
    fly.mockClear();

    await user.click(screen.getByRole("menuitem", { name: "More" }));
    await advance(FRAME * 2);
    expect(menus()).toHaveLength(2);

    expect(fly.mock.calls[0][1]).toMatchObject({ duration: DURATION });
  });

  it("tears down cleanly when unmounted mid-exit", async () => {
    const onOutroEnd = vi.fn();
    const errors: unknown[] = [];
    const onError = (event: ErrorEvent) => errors.push(event.error);
    window.addEventListener("error", onError);

    const { rerender, unmount } = await openMenu({
      transition: { duration: DURATION * 2 },
      onOutroEnd,
    });
    await rerender({ open: false });
    expect(menu()).toBeInTheDocument();

    unmount();
    await advance(DURATION * 5);
    window.removeEventListener("error", onError);

    expect(menu()).not.toBeInTheDocument();
    expect(errors).toEqual([]);
    expect(onOutroEnd).not.toHaveBeenCalled();
  });
});
