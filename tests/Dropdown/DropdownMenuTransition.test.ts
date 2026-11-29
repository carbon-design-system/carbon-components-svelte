import { render, screen } from "@testing-library/svelte";
import type * as TransitionsModule from "../../src/motion/transitions.js";
import { fade, slide } from "../../src/motion/transitions.js";
import {
  advance,
  FRAME,
  setupUser,
  stubReducedMotion,
  useTransitionClock,
} from "../utils/transition-clock";
import DropdownMenuTransition from "./DropdownMenuTransition.test.svelte";

// Wrap the Carbon slide and fade so the test can see the params they run with.
vi.mock("../../src/motion/transitions.js", async (importOriginal) => {
  const original = await importOriginal<typeof TransitionsModule>();
  return {
    ...original,
    slide: vi.fn(original.slide),
    fade: vi.fn(original.fade),
  };
});

/** The preset's transition: a slide in place, a fade in a portal. */
const preset = (portal: boolean) => vi.mocked(portal ? fade : slide);

const DURATION = 40;
/** Long enough for the `fast02` preset to play out. */
const EXIT = 110 + FRAME * 2;
const user = setupUser();
const menu = () => document.getElementById("menu-field");

useTransitionClock();

beforeEach(() => {
  vi.mocked(slide).mockClear();
  vi.mocked(fade).mockClear();
});

describe.each([
  ["Dropdown", "dropdown"],
  ["ComboBox", "combo-box"],
  ["MultiSelect", "multi-select"],
] as const)("%s transition", (_, kind) => {
  describe.each([
    ["in place", false],
    ["in a portal", true],
  ])("%s", (_, portalMenu) => {
    async function openMenu(
      transition?: object | boolean,
      motionMenu?: object | boolean,
    ) {
      render(DropdownMenuTransition, {
        kind,
        portalMenu,
        transition,
        motionMenu,
      } as never);
      const trigger = screen.getByRole("combobox");
      await user.click(trigger);
      expect(menu()).toBeInTheDocument();
      // Let a Svelte 5 entrance finish before testing the exit.
      await advance(DURATION * 4);
      return trigger;
    }

    it("closes at once when unset", async () => {
      const trigger = await openMenu();

      await user.keyboard("{Escape}");

      expect(trigger).toHaveAttribute("aria-expanded", "false");
      expect(menu()).not.toBeInTheDocument();
      expect(slide).not.toHaveBeenCalled();
      expect(fade).not.toHaveBeenCalled();
    });

    it("plays the preset at fast02 and keeps the menu until outroend", async () => {
      const trigger = await openMenu(true);
      const leaving = menu() as HTMLElement & { inert: boolean };
      const onOutroEnd = vi.fn();
      leaving.addEventListener("outroend", onOutroEnd);

      await user.keyboard("{Escape}");

      // The trigger reports closed and the menu takes no clicks while it
      // leaves.
      expect(trigger).toHaveAttribute("aria-expanded", "false");
      expect(trigger).not.toHaveAttribute("aria-controls", "menu-field");
      expect(menu()).toBe(leaving);
      expect(leaving.inert).toBe(true);

      await advance(EXIT);
      expect(menu()).not.toBeInTheDocument();
      expect(onOutroEnd).toHaveBeenCalledTimes(1);
      expect(preset(portalMenu).mock.calls.at(-1)?.[1]).toEqual({
        duration: "fast02",
      });
    });

    it("takes the menu role from Motion", async () => {
      await openMenu(undefined, { duration: DURATION });

      await user.keyboard("{Escape}");

      await advance(EXIT);
      expect(menu()).not.toBeInTheDocument();
      expect(preset(portalMenu).mock.calls.at(-1)?.[1]).toEqual({
        duration: DURATION,
      });
    });

    it("closes at once under reduced motion", async () => {
      stubReducedMotion(true);
      await openMenu({ duration: 10_000 });

      await user.keyboard("{Escape}");

      await advance(FRAME * 2);
      expect(menu()).not.toBeInTheDocument();
    });
  });
});
