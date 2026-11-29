import { render, screen } from "@testing-library/svelte";
import {
  advance,
  FRAME,
  stubReducedMotion,
  useTransitionClock,
} from "../utils/transition-clock";
import LoadingTransition from "./LoadingTransition.test.svelte";

const DURATION = 40;
const target = () => screen.queryByTestId("target");

useTransitionClock();

describe.each(["overlay", "bare", "inline"] as const)(
  "%s transition prop",
  (kind) => {
    it("removes the element at once when unset", async () => {
      const { rerender } = render(LoadingTransition, { kind });
      expect(target()).toBeInTheDocument();

      await rerender({ show: false });

      expect(target()).not.toBeInTheDocument();
    });

    it("fades out before removing, then fires outroend", async () => {
      const onOutroEnd = vi.fn();
      const { rerender } = render(LoadingTransition, {
        kind,
        transition: { duration: DURATION },
        onOutroEnd,
      });
      await advance(DURATION * 3);

      await rerender({ show: false });
      expect(target()).toBeInTheDocument();
      expect(onOutroEnd).not.toHaveBeenCalled();

      await advance(DURATION + FRAME * 2);
      expect(target()).not.toBeInTheDocument();
      expect(onOutroEnd).toHaveBeenCalledTimes(1);
    });

    it("removes the element without waiting under reduced motion", async () => {
      stubReducedMotion(true);
      const onOutroEnd = vi.fn();
      const { rerender } = render(LoadingTransition, {
        kind,
        transition: { duration: 10_000 },
        onOutroEnd,
      });

      await rerender({ show: false });

      await advance(FRAME * 2);
      expect(target()).not.toBeInTheDocument();
      expect(onOutroEnd).toHaveBeenCalledTimes(1);
    });
  },
);

describe("overlay", () => {
  it("is inert while it leaves, so it cannot hold focus or clicks", async () => {
    const { rerender } = render(LoadingTransition, {
      kind: "overlay",
      transition: { duration: DURATION * 4 },
    });
    await advance(DURATION * 8);

    await rerender({ show: false });

    expect((target() as HTMLElement & { inert: boolean }).inert).toBe(true);
  });

  it("releases its document listeners when unmounted mid-exit", async () => {
    const add = vi.spyOn(document, "addEventListener");
    const remove = vi.spyOn(document, "removeEventListener");
    const focusin = (spy: typeof add) =>
      spy.mock.calls.filter(([type]) => type === "focusin").length;

    const { rerender, unmount } = render(LoadingTransition, {
      kind: "overlay",
      transition: { duration: DURATION * 4 },
    });
    await advance(DURATION * 8);
    await rerender({ show: false });
    unmount();

    expect(focusin(add)).toBeGreaterThan(0);
    expect(focusin(remove)).toBe(focusin(add));
  });
});
