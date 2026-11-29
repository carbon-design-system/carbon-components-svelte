import { render, screen } from "@testing-library/svelte";
import { advance, FRAME, useTransitionClock } from "../utils/transition-clock";
import HoverCardTransition from "./HoverCardTransition.test.svelte";

const DURATION = 40;
const body = () => screen.queryByTestId("body");

useTransitionClock();

describe("HoverCard transition prop", () => {
  it("removes the card at once on close when unset", async () => {
    const { rerender } = render(HoverCardTransition, { open: true });
    expect(body()).toBeInTheDocument();

    await rerender({ open: false });

    expect(body()).not.toBeInTheDocument();
  });

  it("keeps the card until its exit has played, then fires outroend", async () => {
    const onOutroEnd = vi.fn();
    const { rerender } = render(HoverCardTransition, {
      open: false,
      transition: { duration: DURATION },
      onOutroEnd,
    });
    await rerender({ open: true });
    // An animated popover opens a flush after it mounts.
    await advance(DURATION * 4);
    expect(body()).toBeInTheDocument();

    await rerender({ open: false });
    await advance(DURATION / 2);
    expect(body()).toBeInTheDocument();
    expect(onOutroEnd).not.toHaveBeenCalled();

    await advance(DURATION / 2 + FRAME * 2);
    expect(body()).not.toBeInTheDocument();
    expect(onOutroEnd).toHaveBeenCalledTimes(1);
  });
});
