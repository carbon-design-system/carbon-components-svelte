import { render, screen } from "@testing-library/svelte";
import type { TransitionProp } from "../../src/motion/resolve-transition.js";
import { type SlideParams } from "../../src/motion/transitions.js";
import {
  advance,
  FRAME,
  playOut,
  stubReducedMotion,
  useTransitionClock,
} from "../utils/transition-clock";
import UIShellTransition from "./UIShellTransition.test.svelte";

const DURATION = 40;
const panel = () => screen.queryByTestId("panel");

/** Open the panel, and let a Svelte 5 entrance finish. */
async function openPanel(props: {
  kind: "action" | "switcher" | "profile";
  transition?: TransitionProp<SlideParams>;
}) {
  const view = render(UIShellTransition, props);
  await view.rerender({ isOpen: true });
  expect(panel()).toBeInTheDocument();
  await advance(DURATION * 4);
  return view;
}

useTransitionClock();

describe.each(["action", "switcher", "profile"] as const)(
  "%s transition prop",
  (kind) => {
    it("removes the panel at once on close when unset", async () => {
      const { rerender } = await openPanel({ kind });

      await rerender({ isOpen: false });

      expect(panel()).not.toBeInTheDocument();
    });

    it("true slides the panel out before removing it", async () => {
      const { rerender } = await openPanel({ kind, transition: true });

      await rerender({ isOpen: false });
      expect(panel()).toBeInTheDocument();

      await playOut();
      expect(panel()).not.toBeInTheDocument();
    });

    it("removes the panel without waiting under reduced motion", async () => {
      stubReducedMotion(true);
      const { rerender } = await openPanel({ kind, transition: true });

      await rerender({ isOpen: false });

      await advance(FRAME * 2);
      expect(panel()).not.toBeInTheDocument();
    });
  },
);
