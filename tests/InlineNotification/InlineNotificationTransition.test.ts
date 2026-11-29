import { render, screen, waitFor } from "@testing-library/svelte";
import type { ComponentProps } from "svelte";
import type * as TransitionsModule from "../../src/motion/transitions.js";
import { slide } from "../../src/motion/transitions.js";
import { user } from "../utils/user";
import InlineNotificationMotion from "./InlineNotificationMotion.test.svelte";
import InlineNotificationTransition from "./InlineNotificationTransition.test.svelte";

vi.mock("../../src/motion/transitions.js", async (importOriginal) => {
  const original = await importOriginal<typeof TransitionsModule>();
  return { ...original, slide: vi.fn(original.slide) };
});

const DURATION = 40;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const target = () => document.querySelector(".bx--inline-notification");

function stubReducedMotion(reduce: boolean) {
  vi.stubGlobal("matchMedia", (media: string) => ({
    matches: reduce,
    media,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

/** Render the notification, and let a Svelte 5 entrance finish. */
async function renderOpen(
  props: Partial<ComponentProps<InlineNotificationTransition>> = {},
) {
  const view = render(InlineNotificationTransition, props);
  expect(target()).toBeInTheDocument();
  await sleep(DURATION * 4);
  return view;
}

/** Render the notification inside `Motion`. */
async function renderInMotion(
  props: Partial<ComponentProps<InlineNotificationMotion>> = {},
) {
  const view = render(InlineNotificationMotion, props);
  expect(target()).toBeInTheDocument();
  await sleep(DURATION * 4);
  return view;
}

beforeEach(() => {
  vi.mocked(slide).mockClear();
  // Svelte 3 and 4 compare the rAF timestamp to `performance.now()`, and
  // jsdom's rAF clock does not always match, which can hang an outro.
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
    setTimeout(() => callback(window.performance.now()), 16),
  );
});

afterEach(() => vi.unstubAllGlobals());

describe.each([
  ["a parent {#if}", { show: false }],
  ["the open prop", { open: false }],
] as const)("transition prop when %s closes it", (_, close) => {
  it("removes the notification at once when unset", async () => {
    const { rerender } = await renderOpen();

    await rerender(close);

    expect(target()).not.toBeInTheDocument();
  });

  it("true slides it out and removes it on outroend", async () => {
    const onOutroEnd = vi.fn();
    const { rerender } = await renderOpen({ transition: true, onOutroEnd });

    await rerender(close);
    expect(target()).toBeInTheDocument();
    expect(onOutroEnd).not.toHaveBeenCalled();

    await waitFor(() => expect(target()).not.toBeInTheDocument());
    expect(onOutroEnd).toHaveBeenCalledTimes(1);
    expect(slide).toHaveBeenCalled();
    expect(vi.mocked(slide).mock.calls[0]?.[1]).toEqual({});
  });

  it("removes it without waiting under reduced motion", async () => {
    stubReducedMotion(true);
    const onOutroEnd = vi.fn();
    const { rerender } = await renderOpen({
      transition: { duration: 10_000 },
      onOutroEnd,
    });

    await rerender(close);

    await waitFor(() => expect(target()).not.toBeInTheDocument(), {
      timeout: 100,
    });
    expect(onOutroEnd).toHaveBeenCalledTimes(1);
  });
});

describe("with a transition", () => {
  it("keeps the title, subtitle, slots and close button", async () => {
    await renderOpen({ transition: true });

    expect(screen.getByText("Saved")).toBeInTheDocument();
    expect(screen.getByText("Your changes were saved.")).toBeInTheDocument();
    expect(screen.getByText("More detail")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Undo" })).toBeInTheDocument();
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

    await waitFor(() => expect(target()).not.toBeInTheDocument());
    expect(onOutroEnd).toHaveBeenCalledTimes(1);
  });

  it("leaves when the parent removes it on close", async () => {
    const onOutroEnd = vi.fn();
    await renderOpen({ transition: true, hideOnClose: true, onOutroEnd });

    await user.click(
      screen.getByRole("button", { name: "Close notification" }),
    );

    // The notification also closes itself, which must not strand its element.
    await waitFor(() => expect(target()).not.toBeInTheDocument());
    expect(onOutroEnd).toHaveBeenCalledTimes(1);
  });
});

describe("inside Motion", () => {
  it("slides out with the notification role from Motion", async () => {
    const { rerender } = await renderInMotion({ motionNotification: true });

    await rerender({ open: false });
    expect(target()).toBeInTheDocument();

    await waitFor(() => expect(target()).not.toBeInTheDocument());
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
