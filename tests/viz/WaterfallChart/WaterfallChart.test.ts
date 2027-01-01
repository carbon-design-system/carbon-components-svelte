import { render, screen, within } from "@testing-library/svelte";
import { user } from "../../utils/user";
import WaterfallChart from "./WaterfallChart.test.svelte";

const slider = () => screen.getByRole("slider", { name: "Revenue bridge" });
const bars = () =>
  Array.from(document.querySelectorAll<SVGRectElement>(".bx--viz-bars__bar"));
const colors = () =>
  bars().map((bar) => bar.style.getPropertyValue("--bx-viz-color"));
const values = () =>
  Array.from(document.querySelectorAll(".bx--viz-labels__label"), (label) =>
    label.textContent?.trim(),
  );
const ticks = () =>
  Array.from(
    document.querySelectorAll(".bx--viz-axis--left .bx--viz-axis__label"),
    (label) => Number(label.textContent),
  );
const cuts = () => document.querySelectorAll(".bx--viz-waterfall__cut");

const tooltip = () =>
  Array.from(
    document.querySelectorAll(".bx--viz-chart-tooltip__row"),
    (row) => [
      row.querySelector(".bx--viz-chart-tooltip__label")?.textContent,
      row.querySelector(".bx--viz-chart-tooltip__value")?.textContent,
      row
        .querySelector<HTMLElement>(".bx--viz-chart-tooltip__swatch")
        ?.style.getPropertyValue("--bx-viz-color"),
    ],
  );

const RED = "var(--cds-viz-error)";
const GREEN = "var(--cds-viz-success)";
const TOTAL = "var(--cds-viz-neutral)";
const CONTEXT = "var(--cds-border-strong-01)";

describe("WaterfallChart", () => {
  it("colors a step by whether its direction is good, and writes its sign", async () => {
    const { rerender } = render(WaterfallChart);

    expect(colors()).toEqual([TOTAL, GREEN, RED, TOTAL]);
    expect(values()).toEqual(["100", "+60", "\u221230", "130"]);

    await rerender({ options: { positive: "down" } });
    expect(colors()).toEqual([TOTAL, RED, GREEN, TOTAL]);
  });

  it("keeps the color of the highlighted step", () => {
    render(WaterfallChart, { options: { highlight: ["Refunds"] } });

    expect(colors()).toEqual([CONTEXT, CONTEXT, RED, CONTEXT]);
  });

  it("sizes the axis to the running total, not to any one step", () => {
    render(WaterfallChart);

    expect(ticks()[0]).toBe(0);
    expect(ticks().at(-1)).toBeGreaterThanOrEqual(160);
    expect(cuts()).toHaveLength(0);
  });

  it("starts near the changes and cuts the totals without zero", () => {
    render(WaterfallChart, { options: { zero: false } });

    expect(ticks()[0]).toBeGreaterThan(0);
    expect(ticks()[0]).toBeLessThan(100);
    expect(cuts()).toHaveLength(2);
  });

  it("keeps zero where the totals are close to it", () => {
    render(WaterfallChart, {
      data: [
        { step: "Start", change: 5 },
        { step: "Sales", change: 60 },
        { step: "End", change: null },
      ],
      options: { zero: false },
    });

    expect(ticks()[0]).toBe(0);
    expect(cuts()).toHaveLength(0);
  });

  it("says the largest rise and fall, not the highest total", () => {
    render(WaterfallChart);

    expect(slider()).toHaveAccessibleDescription(
      "4 steps, Start to End. Largest rise: 60, Sales. Largest fall: 30, Refunds.",
    );
  });

  it("tells the change of a step and the total after it, in its color", async () => {
    render(WaterfallChart);

    slider().focus();
    await user.keyboard("{Home}{ArrowRight}");
    expect(tooltip()).toEqual([
      ["Change", "+60", GREEN],
      ["Total", "160", ""],
    ]);

    await user.keyboard("{ArrowRight}");
    expect(tooltip()).toEqual([
      ["Change", "\u221230", RED],
      ["Total", "130", ""],
    ]);
  });

  it("writes a negative total with the sign of a fall", () => {
    render(WaterfallChart, {
      data: [
        { step: "Start", change: 20 },
        { step: "Sales", change: -29 },
        { step: "End", change: null },
      ],
    });

    expect(values()).toEqual(["20", "\u221229", "\u22129"]);
  });

  it("reads what a total adds up to, in the tooltip and the table", async () => {
    const onselect = vi.fn();
    const { rerender } = render(WaterfallChart, { onselect });

    slider().focus();
    await user.keyboard("{End}{Enter}");
    expect(tooltip()).toEqual([["Total", "130", TOTAL]]);
    expect(onselect).toHaveBeenCalledWith(
      expect.objectContaining({
        index: 3,
        datum: { step: "End", change: null },
      }),
    );

    await rerender({ options: { view: "table" } });
    expect(
      within(screen.getByRole("row", { name: /End/ })).getByRole("cell"),
    ).toHaveTextContent("130");
  });

  it("names the values after their field when it has no title", () => {
    render(WaterfallChart, { options: { title: "", view: "table" } });

    expect(
      screen.getByRole("columnheader", { name: "Change" }),
    ).toBeInTheDocument();
  });
});
