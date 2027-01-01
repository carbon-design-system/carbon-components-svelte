import { render, screen, within } from "@testing-library/svelte";
import { user } from "../../utils/user";
import BoxplotChart from "./BoxplotChart.test.svelte";

const slider = () => screen.getByRole("slider", { name: "Latency" });
const tooltip = () => document.querySelector(".bx--viz-chart-tooltip");
const slots = () => Array.from(document.querySelectorAll(".bx--viz-slot"));

describe("BoxplotChart", () => {
  it("draws a box per group that has values, and a circle per outlier", () => {
    render(BoxplotChart);

    expect(
      slots().map(
        (slot) => slot.querySelectorAll(".bx--viz-boxes__outlier").length,
      ),
    ).toEqual([1, 0]);
  });

  it("reads the highest value as the maximum, and a quartile with the decimals of the data", async () => {
    render(BoxplotChart);

    slider().focus();
    await user.keyboard("{ArrowRight}");
    for (const text of [
      /Maximum\s*300/,
      /Upper quartile\s*78/,
      /Median\s*55/,
      /Lower quartile\s*33/,
      /Minimum\s*10/,
      /Count\s*10/,
    ]) {
      expect(tooltip()).toHaveTextContent(text);
    }
    expect(slots()[1]).toHaveClass("bx--viz-slot--dimmed");
  });

  it("says the highest and the lowest median", async () => {
    const { rerender } = render(BoxplotChart);

    expect(slider()).toHaveAccessibleDescription(
      "2 groups, api to web. Highest median: 120, web. Lowest median: 55, api.",
    );

    await rerender({ data: [{ service: "api", ms: 5 }] });
    expect(slider()).toHaveAccessibleDescription(
      "1 group, api. Highest median: 5, api.",
    );
  });

  it.each(["box", "swarm", "violin"] as const)(
    "selects a group by its name, with its rows, in a %s chart",
    async (chart) => {
      const selected = () =>
        slots().map((slot) =>
          slot.classList.contains("bx--viz-slot--selected"),
        );
      const onselect = vi.fn();
      render(BoxplotChart, {
        chart,
        onselect,
        options: { selected: "api" },
      });
      expect(selected()).toEqual([true, false]);

      slider().focus();
      await user.keyboard("{End}{Enter}");
      expect(onselect).toHaveBeenCalledWith({
        group: "web",
        rows: expect.arrayContaining([{ service: "web", ms: 100 }]),
        originalEvent: expect.any(KeyboardEvent),
      });
      expect(selected()).toEqual([false, true]);

      await user.click(screen.getByRole("button", { name: "Reset zoom" }));
      expect(selected()).toEqual([false, false]);
    },
  );

  it("writes the statistics with the same decimals, and the count whole", async () => {
    render(BoxplotChart, {
      data: [41, 41.5, 42, 42, 43.7].map((ms) => ({ service: "api", ms })),
    });

    slider().focus();
    await user.keyboard("{ArrowRight}");
    expect(tooltip()).toHaveTextContent(/Upper quartile\s*42\.0/);
    expect(tooltip()).toHaveTextContent(/Count\s*5$/);
  });

  it("draws a group of fewer than five values as dots, not as a violin", () => {
    render(BoxplotChart, {
      chart: "violin",
      data: [10, 20, 30, 40, 50, 60]
        .map((ms) => ({ service: "api", ms }))
        .concat([
          { service: "web", ms: 12 },
          { service: "web", ms: 48 },
        ]),
    });

    expect(
      slots().map((slot) => [
        slot.querySelectorAll(".bx--viz-violins__body").length,
        slot.querySelectorAll(".bx--viz-swarm__dot").length,
      ]),
    ).toEqual([
      [1, 0],
      [0, 2],
    ]);
  });

  it("lists every statistic in the table", () => {
    render(BoxplotChart, {
      options: { view: "table", statLabels: { median: "Middle" } },
    });

    expect(
      within(screen.getByRole("table"))
        .getAllByRole("columnheader")
        .map((header) => header.textContent?.trim()),
    ).toEqual([
      "Service",
      "Maximum",
      "Upper quartile",
      "Middle",
      "Lower quartile",
      "Minimum",
    ]);
  });

  it.each(["swarm", "violin"] as const)(
    "starts the log axis of a %s below the lowest value above zero",
    (chart) => {
      const data = [0, 0.4, 30, 40, 50, 60, 200].map((ms) => ({
        service: "api",
        ms,
      }));
      render(BoxplotChart, { chart, data, options: { yScale: "log" } });

      expect(
        document
          .querySelector(".bx--viz-axis--left .bx--viz-axis__label")
          ?.textContent?.trim(),
      ).toBe("0.1");
    },
  );

  it.each(["swarm", "violin"] as const)(
    "names the categories of a %s after their field",
    (chart) => {
      render(BoxplotChart, { chart, options: { view: "table" } });

      expect(
        screen.getByRole("columnheader", { name: "Service" }),
      ).toBeInTheDocument();
    },
  );
});
