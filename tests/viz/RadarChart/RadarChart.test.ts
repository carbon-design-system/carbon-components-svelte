import { render, screen } from "@testing-library/svelte";
import { user } from "../../utils/user";
import RadarChart from "./RadarChart.test.svelte";

const slider = () => screen.getByRole("slider", { name: "Scores" });
const said = () => slider().getAttribute("aria-valuetext");
const areas = () => document.querySelectorAll(".bx--viz-radar__shape");
const cells = () =>
  Array.from(screen.getByRole("table").querySelectorAll("tr")).map((row) =>
    Array.from(row.children).map((cell) => cell.textContent?.trim()),
  );

describe("RadarChart", () => {
  it("goes through the measures, and says what each series has", async () => {
    const onhover = vi.fn();
    render(RadarChart, { onhover });
    expect(said()).toBe("3 measures, 2 series.");

    slider().focus();
    await user.keyboard("{ArrowRight}");
    expect(said()).toBe("Price: Halden 4, Alpina 8");
    await user.keyboard("{End}");
    expect(said()).toBe("Contact: Halden 7, Alpina –");
    expect(onhover).toHaveBeenLastCalledWith({
      axis: "Contact",
      points: [
        { series: "Halden", value: 7 },
        { series: "Alpina", value: null },
      ],
    });
  });

  it("selects a measure with Enter when `selectable`", async () => {
    const onselect = vi.fn();
    const { rerender } = render(RadarChart, { onselect });
    slider().focus();
    await user.keyboard("{ArrowRight}{Enter}");
    expect(onselect).not.toHaveBeenCalled();

    await rerender({ options: { selectable: true } });
    await user.keyboard("{Enter}");
    expect(onselect).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("selected")).toHaveTextContent("Price");
    expect(said()).toBe("Price: Halden 4, Alpina 8, selected");
    await user.keyboard("{Enter}");
    expect(screen.getByTestId("selected").textContent).toBe("");
  });

  it("fills only a series with every value", () => {
    render(RadarChart);
    expect(areas()).toHaveLength(1);
  });

  it("leaves a hidden series out of the plot and the table", async () => {
    render(RadarChart, { options: { view: "table" } });
    expect(cells()).toEqual([
      ["Measure", "Halden", "Alpina"],
      ["Price", "4", "8"],
      ["Speed", "9", "5"],
      ["Contact", "7", "–"],
    ]);
    await user.click(screen.getByRole("button", { name: /Alpina/ }));
    expect(cells()[0]).toEqual(["Measure", "Halden"]);
  });

  it("writes all values with the same decimals", () => {
    render(RadarChart, {
      options: {
        view: "table",
        series: undefined,
        data: [
          { topic: "Price", score: 7.1 },
          { topic: "Speed", score: 6 },
        ],
      },
    });
    expect(cells().slice(1)).toEqual([
      ["Price", "7.1"],
      ["Speed", "6.0"],
    ]);
  });

  it("takes rows without a series as one", () => {
    render(RadarChart, {
      options: { series: undefined, data: [{ topic: "Price", score: 3 }] },
    });
    slider().focus();
    expect(screen.queryByRole("button", { name: "Value" })).toBeNull();
    expect(said()).toBe("1 measure, 1 series.");
  });
});
