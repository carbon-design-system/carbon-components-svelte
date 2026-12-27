import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { tick } from "svelte";
import StackedBar from "./StackedBar/StackedBar.test.svelte";
import UptimeBar from "./UptimeBar/UptimeBar.test.svelte";

// Ten marks, each 6px wide with 4px after it.
const data = Array.from({ length: 10 }, (_, index) => ({
  label: `Nov ${index + 1}`,
  status: "ok" as const,
}));

function setup() {
  const select = vi.fn();
  render(UptimeBar, {
    data,
    onselect: (detail) => select((detail as { index: number }).index),
  });
  const buttons = screen.getAllByRole("button");
  for (const [index, button] of buttons.entries()) {
    button.getBoundingClientRect = () => new DOMRect(index * 10, 0, 6, 12);
  }
  const strip = buttons[0].parentElement as HTMLElement;
  strip.getBoundingClientRect = () => new DOMRect(0, 0, 100, 24);
  const label = () => strip.querySelector(".bx--viz-press-label");
  const touch = (type: string, target: HTMLElement, clientX: number) =>
    fireEvent(
      target,
      new PointerEvent(type, {
        bubbles: true,
        clientX,
        pointerId: 1,
        pointerType: "touch",
        isPrimary: true,
      }),
    );
  return { select, buttons, strip, label, touch };
}

describe("a strip of marks as one press area", () => {
  it("picks the nearest mark for a press beside it, once for a press on it", async () => {
    const { select, buttons, strip } = setup();

    await fireEvent.click(strip, { clientX: 27 });
    expect(select.mock.calls).toEqual([[2]]);
    expect(buttons[2]).toHaveAttribute("aria-pressed", "true");
    expect(buttons[2]).toHaveFocus();

    await fireEvent.click(buttons[5], { clientX: 52 });
    expect(select.mock.calls).toEqual([[2], [5]]);
  });

  it("names the mark under a sliding finger, and picks the last one", async () => {
    const { select, buttons, label, touch } = setup();

    await touch("pointerdown", buttons[1], 13);
    await tick();
    expect(label()).toHaveTextContent("Nov 2");

    await touch("pointermove", buttons[1], 71);
    await tick();
    expect(label()).toHaveTextContent("Nov 8");
    expect(select).not.toHaveBeenCalled();

    await touch("pointerup", buttons[1], 71);
    // A browser can send a click to the mark where the slide started, and
    // not always at once.
    await new Promise((resolve) => setTimeout(resolve, 5));
    await fireEvent.click(buttons[1], { clientX: 71, detail: 1 });
    expect(select.mock.calls).toEqual([[7]]);
    expect(label()).toBeNull();
    await fireEvent.click(buttons[1], { detail: 0 });
    expect(select.mock.calls).toEqual([[7], [1]]);
  });

  it("ends the press where a pen lifts outside the strip", async () => {
    const { select, buttons, label, touch } = setup();

    await touch("pointerdown", buttons[1], 13);
    await tick();
    expect(label()).toHaveTextContent("Nov 2");
    await touch("pointerup", document.body, 13);
    await tick();
    expect(label()).toBeNull();
    expect(select).not.toHaveBeenCalled();
  });

  it("picks nothing once the page takes the touch to scroll", async () => {
    const { select, buttons, label, touch } = setup();

    await touch("pointerdown", buttons[1], 13);
    await tick();
    expect(label()).toHaveTextContent("Nov 2");
    await touch("pointercancel", buttons[1], 13);
    await tick();
    expect(label()).toBeNull();
    expect(select).not.toHaveBeenCalled();
  });

  it("picks the last part for a press on what is left of the bar", async () => {
    const select = vi.fn();
    render(StackedBar, {
      max: 200,
      onselect: (detail) => select((detail as { index: number }).index),
    });
    const bar = screen.getByTestId("selectable");
    for (const [index, button] of within(bar)
      .getAllByRole("button")
      .entries()) {
      button.getBoundingClientRect = () => new DOMRect(index * 10, 0, 10, 12);
    }
    const rest = bar.querySelector(".bx--viz-stacked-bar__rest") as HTMLElement;

    await fireEvent.click(rest, { clientX: 90 });
    expect(select.mock.calls).toEqual([[3]]);
  });
});
