import { render, screen } from "@testing-library/svelte";
import type { TransitionProp } from "../../src/motion/resolve-transition.js";
import { slide, type SlideParams } from "../../src/motion/transitions.js";
import {
  advance,
  FRAME,
  stubReducedMotion,
  useTransitionClock,
} from "../utils/transition-clock";
import HeaderSearchTransition from "./HeaderSearchTransition.test.svelte";

vi.mock("../../src/motion/transitions.js", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../../src/motion/transitions.js")>();
  return { ...actual, slide: vi.fn(actual.slide) };
});

const DURATION = 40;
/** Long enough for the `fast02` preset to play out. */
const EXIT = 110 + FRAME * 2;
const menu = () =>
  document.querySelector<HTMLElement>(
    ".bx--header-search-menu, .bx--header__search-menu-rich",
  );

/** Open the search, and let a Svelte 5 entrance finish. */
async function openSearch(props: {
  kind: "results" | "rich";
  transition?: TransitionProp<SlideParams>;
  motionMenu?: boolean | { duration?: number };
  onEvent?: (name: string) => void;
  onSelect?: () => void;
}) {
  const view = render(HeaderSearchTransition, props);
  await view.rerender({ active: true });
  await advance(DURATION * 4);
  expect(menu()).toBeInTheDocument();
  return view;
}

useTransitionClock();

beforeEach(() => {
  vi.mocked(slide).mockClear();
});

describe.each(["results", "rich"] as const)("%s transition", (kind) => {
  it("removes the menu at once on close when unset", async () => {
    const { rerender } = await openSearch({ kind });

    await rerender({ active: false });

    expect(menu()).not.toBeInTheDocument();
  });

  it("true slides at fast02 and keeps the menu until outroend", async () => {
    const onEvent = vi.fn();
    const { rerender } = await openSearch({
      kind,
      transition: true,
      onEvent,
    });
    expect(slide).toHaveBeenCalled();
    for (const [, params] of vi.mocked(slide).mock.calls) {
      expect(params).toEqual({ duration: "fast02" });
    }
    onEvent.mockClear();

    await rerender({ active: false });
    expect(menu()).toBeInTheDocument();
    await advance(FRAME);
    expect(onEvent).toHaveBeenCalledWith("outrostart");
    expect(onEvent).not.toHaveBeenCalledWith("outroend");

    await advance(EXIT);
    expect(menu()).not.toBeInTheDocument();
    expect(onEvent).toHaveBeenCalledWith("outroend");
  });

  it("slides with the menu role from Motion", async () => {
    const { rerender } = await openSearch({
      kind,
      motionMenu: { duration: DURATION * 10 },
    });
    expect(slide).toHaveBeenCalled();

    await rerender({ active: false });
    await advance(DURATION * 4);

    expect(menu()).toBeInTheDocument();
  });

  it("closes the trigger and is inert while it leaves", async () => {
    const { rerender } = await openSearch({
      kind,
      transition: { duration: DURATION * 10 },
    });
    expect(screen.getByRole("button", { name: "Search" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );

    await rerender({ active: false });

    await advance(FRAME);
    expect(menu()?.inert).toBe(true);
    expect(menu()).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Search" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    if (kind === "rich") {
      expect(screen.getByRole("combobox")).toHaveAttribute(
        "aria-expanded",
        "false",
      );
    }
  });

  it("is not inert after a reopen reverses the exit", async () => {
    const { rerender } = await openSearch({
      kind,
      transition: { duration: DURATION * 10 },
    });

    await rerender({ active: false });
    await advance(DURATION);
    await rerender({ active: true });
    await advance(DURATION * 14);

    expect(menu()).toBeInTheDocument();
    expect(menu()?.inert).toBe(false);
  });

  it("forwards introstart and introend on open", async () => {
    const onEvent = vi.fn();
    const view = render(HeaderSearchTransition, {
      kind,
      transition: { duration: DURATION },
      onEvent,
    });
    await view.rerender({ active: true });

    await advance(DURATION + FRAME * 2);
    expect(onEvent).toHaveBeenCalledWith("introend");
    expect(onEvent).toHaveBeenCalledWith("introstart");
    expect(onEvent).not.toHaveBeenCalledWith("outrostart");
  });

  it("removes the menu without waiting under reduced motion", async () => {
    stubReducedMotion(true);
    const onEvent = vi.fn();
    const { rerender } = await openSearch({
      kind,
      transition: { duration: 10_000 },
      onEvent,
    });

    await rerender({ active: false });

    await advance(FRAME * 2);
    expect(menu()).not.toBeInTheDocument();
    expect(onEvent).toHaveBeenCalledWith("outroend");
  });
});

describe("results transition", () => {
  it.each([undefined, true])(
    "selects a result by click with transition %s",
    async (transition) => {
      const onSelect = vi.fn();
      await openSearch({ kind: "results", transition, onSelect });

      screen.getByText("Beta").click();

      await advance(EXIT);
      expect(onSelect).toHaveBeenCalledTimes(1);
      expect(onSelect.mock.calls[0][0].detail.selectedResultIndex).toBe(1);
    },
  );
});
