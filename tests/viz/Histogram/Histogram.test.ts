import { render, screen } from "@testing-library/svelte";
import { rowTexts } from "../../utils/row-texts";
import { user } from "../../utils/user";
import SyncedHistogram from "./Histogram.sync.test.svelte";
import Histogram from "./Histogram.test.svelte";

const slider = () => screen.getByRole("slider", { name: "Latency" });
const bars = () =>
  Array.from(document.querySelectorAll<SVGRectElement>(".bx--viz-bars__bar"));
const highlightedBars = () =>
  bars().filter((bar) => !bar.classList.contains("bx--viz-bars__bar--dimmed"));
const size = (bar: SVGRectElement, name: string) =>
  Number(bar.getAttribute(name));
const tooltipTitle = () =>
  document.querySelector(".bx--viz-chart-tooltip__title");
const tooltipCount = () =>
  document.querySelector(".bx--viz-chart-tooltip__value");

describe("Histogram", () => {
  it("counts values into bins that touch, over an axis from edge to edge", () => {
    render(Histogram);

    // [0, 2) [2, 4) [4, 6) [6, 8) is empty, [8, 10]
    expect(bars()).toHaveLength(4);
    expect(size(bars()[1], "height")).toBeCloseTo(
      size(bars()[0], "height") * 5,
    );
    expect(size(bars()[1], "x") - size(bars()[0], "x")).toBeCloseTo(
      size(bars()[0], "width") + 1,
    );
    const labels = Array.from(
      document.querySelectorAll(".bx--viz-axis--bottom .bx--viz-axis__label"),
    ).map((node) => node.textContent?.trim());
    expect([labels[0], labels.at(-1)]).toEqual(["0", "10"]);
  });

  it("reads the bins, not the change from the first to the last", () => {
    render(Histogram);
    expect(slider()).toHaveAttribute("aria-valuetext", "5 bins, 0–2 to 8–10.");
    expect(slider()).toHaveAccessibleDescription(
      "5 bins, 0–2 to 8–10. Highest: 5, 2–4. Lowest: 0, 6–8.",
    );
  });

  it("steps through the bins, empty ones too, and selects one", async () => {
    const onselect = vi.fn();
    render(Histogram, { onselect });

    slider().focus();
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(slider()).toHaveAttribute("aria-valuetext", "2–4: Count 5");
    expect(highlightedBars()).toEqual([bars()[1]]);

    await user.keyboard("{Enter}");
    expect(onselect).toHaveBeenCalledWith(
      expect.objectContaining({
        datum: { x0: 2, x1: 4, x: 3, count: 5 },
        index: 1,
      }),
    );
    expect(bars()[1]).toHaveClass("bx--viz-bars__bar--selected");

    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(slider()).toHaveAttribute("aria-valuetext", "6–8: Count 0");
  });

  it("highlights the containing bin and keeps the ruler at the shared x", async () => {
    render(SyncedHistogram);

    screen.getByRole("slider", { name: "Samples" }).focus();
    await user.keyboard("{ArrowRight}");

    expect(screen.getByTestId("histogram-ruler").getAttribute("x1")).toBe(
      screen.getByTestId("samples-ruler").getAttribute("x1"),
    );
    expect(highlightedBars()).toEqual([bars()[1]]);
  });

  it("shows the containing bin's range and count for a shared x", async () => {
    render(SyncedHistogram);

    screen.getByRole("slider", { name: "Samples" }).focus();
    await user.keyboard("{ArrowRight}");

    expect(tooltipCount()).toHaveTextContent(/^17$/);
    expect(tooltipTitle()).toHaveTextContent(/^50–60$/);
  });

  it("includes the lower edge of a bin and the upper edge of the last bin", async () => {
    render(SyncedHistogram, {
      rangeFormat: (from, to) => `${from} to ${to} ms`,
    });

    screen.getByRole("slider", { name: "Samples" }).focus();
    await user.keyboard("{ArrowRight}{ArrowRight}");

    expect(highlightedBars()).toEqual([bars()[2]]);
    expect(tooltipCount()).toHaveTextContent(/^29$/);
    expect(tooltipTitle()).toHaveTextContent(/^60 to 80 ms$/);

    // At 61 the previous bin's midpoint is closer.
    await user.keyboard("{ArrowRight}");
    expect(highlightedBars()).toEqual([bars()[2]]);
    expect(tooltipCount()).toHaveTextContent(/^29$/);

    await user.keyboard("{End}");
    expect(highlightedBars()).toEqual([bars()[2]]);
    expect(tooltipCount()).toHaveTextContent(/^29$/);
  });

  it("refreshes the containing bin when the bins change during a shared hover", async () => {
    const { rerender } = render(SyncedHistogram);

    screen.getByRole("slider", { name: "Samples" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(highlightedBars()).toEqual([bars()[1]]);

    await rerender({
      bins: [
        { x0: 40, x1: 58, count: 23 },
        { x0: 58, x1: 70, count: 12 },
        { x0: 70, x1: 80, count: 8 },
      ],
    });

    expect(highlightedBars()).toEqual([bars()[0]]);
    expect(tooltipTitle()).toHaveTextContent(/^40–58$/);
    expect(tooltipCount()).toHaveTextContent(/^23$/);
  });

  it("takes bins counted elsewhere, and lists them in the table", () => {
    render(Histogram, {
      options: {
        bins: [
          { x0: 0, x1: 5, count: 3 },
          { x0: 5, x1: 10, count: 6 },
        ],
        rangeFormat: (from, to) => `${from} to ${to} ms`,
        view: "table",
      },
    });
    expect(rowTexts(screen.getByRole("table"))).toEqual([
      ["Milliseconds", "Count"],
      ["0 to 5 ms", "3"],
      ["5 to 10 ms", "6"],
    ]);
  });

  it("counts zero and less in the table alone on a log axis", async () => {
    const data = [-2, 0, 1, 5, 20, 300, 400].map((ms) => ({ ms }));
    const options = { xScale: "log", bins: 3, domain: undefined } as const;
    const { rerender } = render(Histogram, { data, options });

    expect(bars()).toHaveLength(3);
    for (const bar of bars()) {
      expect(size(bar, "width")).toBeCloseTo(size(bars()[0], "width"));
    }
    slider().focus();
    await user.keyboard("{ArrowRight}");
    expect(slider()).toHaveAttribute("aria-valuetext", "1–10: Count 2");

    await rerender({ options: { ...options, view: "table" } });
    expect(rowTexts(screen.getByRole("table")).slice(1)).toEqual([
      ["−2–0", "2"],
      ["1–10", "2"],
      ["10–100", "1"],
      ["100–1K", "2"],
    ]);
  });

  it("lists a given bin from zero on a log axis, and doesn't draw it", async () => {
    const bins = [
      { x0: 0, x1: 1, count: 9 },
      { x0: 1, x1: 10, count: 4 },
      { x0: 10, x1: 100, count: 2 },
    ];
    const { rerender } = render(Histogram, {
      options: { bins, xScale: "log" },
    });
    expect(bars()).toHaveLength(2);

    await rerender({ options: { bins, xScale: "log", view: "table" } });
    expect(rowTexts(screen.getByRole("table"))[1]).toEqual(["0–1", "9"]);
  });

  it("marks values inside the bins only", () => {
    render(Histogram, {
      options: {
        markers: [
          { x: 3, label: "p50" },
          { x: 8.5, label: "p95" },
          { x: 99 },
          { x: Number.NaN, label: "p99" },
        ],
      },
    });
    expect(
      Array.from(document.querySelectorAll(".bx--viz-marker__label")).map(
        (node) => node.textContent?.trim(),
      ),
    ).toEqual(["p50", "p95"]);
    expect(document.querySelectorAll(".bx--viz-marker__line")).toHaveLength(2);
  });

  it("says so without data", () => {
    render(Histogram, { data: [] });
    expect(screen.getByText("No data")).toBeInTheDocument();
  });
});
