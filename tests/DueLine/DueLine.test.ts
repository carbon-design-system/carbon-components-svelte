import { render, screen } from "@testing-library/svelte";
import DueLine from "carbon-components-svelte/DueLine/DueLine.svelte";
import { tick } from "svelte";

const NOW = Date.UTC(2026, 10, 3, 9, 12, 20);
const MINUTE = 60_000;

describe("DueLine", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("follows the clock at the start of each minute", async () => {
    vi.useFakeTimers({ now: NOW });
    render(DueLine, {
      from: NOW - 60 * MINUTE,
      to: NOW + 60 * MINUTE,
      due: NOW + MINUTE / 2,
      "data-testid": "line",
    });
    const left = () =>
      screen.getByTestId("line").querySelector(".bx--due-line__left");
    expect(left()).toHaveClass("bx--due-line__left--soon");

    vi.advanceTimersByTime(40_000);
    await tick();
    expect(left()).toHaveClass("bx--due-line__left--overdue");
  });
});
