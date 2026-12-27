import { render, screen } from "@testing-library/svelte";
import type { ComponentProps } from "svelte";
import type * as TransitionsModule from "../../src/motion/transitions.js";
import { fly, slide } from "../../src/motion/transitions.js";
import InlineNotificationMotion from "../InlineNotification/InlineNotificationMotion.test.svelte";
import InlineNotificationTransition from "../InlineNotification/InlineNotificationTransition.test.svelte";
import ToastNotificationTransition from "../ToastNotification/ToastNotificationTransition.test.svelte";
import {
  advance,
  FRAME,
  playOut,
  setupUser,
  stubReducedMotion,
  useTransitionClock,
} from "../utils/transition-clock";

vi.mock("../../src/motion/transitions.js", async (importOriginal) => {
  const original = await importOriginal<typeof TransitionsModule>();
  return {
    ...original,
    fly: vi.fn(original.fly),
    slide: vi.fn(original.slide),
  };
});

const DURATION = 40;
const user = setupUser();
useTransitionClock();

describe.each([
  {
    name: "InlineNotification",
    Fixture: InlineNotificationTransition,
    root: ".bx--inline-notification",
    transition: slide,
    params: {},
    texts: ["Saved", "Your changes were saved.", "More detail"],
    action: "Undo",
  },
  {
    name: "ToastNotification",
    Fixture: ToastNotificationTransition,
    root: ".bx--toast-notification",
    transition: fly,
    params: { x: 32, collapse: true },
    texts: ["Deployed", "Build 42 is live.", "Just now", "More detail"],
    action: "View",
  },
])("$name", ({ Fixture, root, transition, params, texts, action }) => {
  const target = () => document.querySelector(root);

  /** Render the notification, and let a Svelte 5 entrance finish. */
  async function renderOpen(
    props: Partial<ComponentProps<InlineNotificationTransition>> = {},
  ) {
    const view = render(Fixture, props);
    expect(target()).toBeInTheDocument();
    await advance(DURATION * 4);
    return view;
  }

  describe.each([
    ["a parent {#if}", { show: false }],
    ["the open prop", { open: false }],
  ] as const)("transition prop when %s closes it", (_, close) => {
    it("removes the notification at once when unset", async () => {
      const { rerender } = await renderOpen();

      await rerender(close);

      expect(target()).not.toBeInTheDocument();
    });

    it("true plays it out and removes it on outroend", async () => {
      const onOutroEnd = vi.fn();
      const { rerender } = await renderOpen({ transition: true, onOutroEnd });

      await rerender(close);
      expect(target()).toBeInTheDocument();
      expect(onOutroEnd).not.toHaveBeenCalled();

      await playOut();
      expect(target()).not.toBeInTheDocument();
      expect(onOutroEnd).toHaveBeenCalledTimes(1);
      expect(transition).toHaveBeenCalled();
      expect(vi.mocked(transition).mock.calls[0]?.[1]).toEqual(params);
    });

    it("removes it without waiting under reduced motion", async () => {
      stubReducedMotion(true);
      const onOutroEnd = vi.fn();
      const { rerender } = await renderOpen({
        transition: { duration: 10_000 },
        onOutroEnd,
      });

      await rerender(close);

      await advance(FRAME * 2);
      expect(target()).not.toBeInTheDocument();
      expect(onOutroEnd).toHaveBeenCalledTimes(1);
    });
  });

  describe("with a transition", () => {
    it("keeps its text and slots", async () => {
      await renderOpen({ transition: true });

      for (const text of texts) {
        expect(screen.getByText(text)).toBeInTheDocument();
      }
      expect(screen.getByRole("button", { name: action })).toBeInTheDocument();
    });

    it("closes from the close button, then leaves on outroend", async () => {
      const onClose = vi.fn();
      const onOutroEnd = vi.fn();
      await renderOpen({ transition: true, onClose, onOutroEnd });

      await user.click(
        screen.getByRole("button", { name: "Close notification" }),
      );
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(target()).toBeInTheDocument();

      await playOut();
      expect(target()).not.toBeInTheDocument();
      expect(onOutroEnd).toHaveBeenCalledTimes(1);
    });

    it("leaves when the parent removes it on close", async () => {
      const onOutroEnd = vi.fn();
      await renderOpen({ transition: true, hideOnClose: true, onOutroEnd });

      await user.click(
        screen.getByRole("button", { name: "Close notification" }),
      );

      // The notification also closes itself, which must not strand its element.
      await playOut();
      expect(target()).not.toBeInTheDocument();
      expect(onOutroEnd).toHaveBeenCalledTimes(1);
    });
  });
});

describe("InlineNotification inside Motion", () => {
  const target = () => document.querySelector(".bx--inline-notification");

  async function renderInMotion(
    props: Partial<ComponentProps<InlineNotificationMotion>> = {},
  ) {
    const view = render(InlineNotificationMotion, props);
    expect(target()).toBeInTheDocument();
    await advance(DURATION * 4);
    return view;
  }

  it("slides out with the notification role from Motion", async () => {
    const { rerender } = await renderInMotion({ motionNotification: true });

    await rerender({ open: false });
    expect(target()).toBeInTheDocument();

    await playOut();
    expect(target()).not.toBeInTheDocument();
    expect(slide).toHaveBeenCalled();
  });

  it("lets its own transition win over Motion", async () => {
    const { rerender } = await renderInMotion({
      motionNotification: true,
      transition: false,
    });

    await rerender({ open: false });

    expect(target()).not.toBeInTheDocument();
    expect(slide).not.toHaveBeenCalled();
  });
});
