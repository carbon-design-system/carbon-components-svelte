import { fireEvent, render, screen } from "@testing-library/svelte";
import { user } from "../../utils/user";
import RidgelineChart from "./RidgelineChart.test.svelte";

const slider = () => screen.getByRole("slider", { name: "Cycle time" });
const rows = () =>
  Array.from(document.querySelectorAll<SVGGElement>(".bx--viz-ridge"));
const cells = () =>
  Array.from(screen.getByRole("table").querySelectorAll("tr")).map((row) =>
    Array.from(row.children).map((cell) => cell.textContent?.trim()),
  );

describe("RidgelineChart", () => {
  it("keeps the row of a series without a value, and writes even decimals", () => {
    render(RidgelineChart, { options: { view: "table" } });

    expect(cells()).toEqual([
      ["Week", "Median", "Peak", "Count"],
      ["W1", "41.0", expect.stringMatching(/^41\.\d$/), "5"],
      ["W2", "–", "–", "0"],
      ["W3", "39.0", "–", "4"],
    ]);
  });

  it("goes down the rows with the keys, and says the highest and the lowest median", async () => {
    const onhover = vi.fn();
    render(RidgelineChart, { onhover });

    expect(slider()).toHaveAccessibleDescription(
      "3 groups, W1 to W3. Highest median: 41.0, W1. Lowest median: 39.0, W3.",
    );
    slider().focus();
    await user.keyboard("{ArrowDown}");
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      expect.stringMatching(/^W1: Median 41\.0, Peak 41\.\d, Count 5$/),
    );
    expect(onhover).toHaveBeenLastCalledWith(
      expect.objectContaining({ series: "W1", median: 41, count: 5 }),
    );
    await user.keyboard("{ArrowDown}");
    expect(slider()).toHaveAttribute("aria-valuetext", "W2: Count 0");
  });

  it("says the values of a row in the tooltip", async () => {
    render(RidgelineChart);

    slider().focus();
    await user.keyboard("{End}");
    expect(document.querySelector(".bx--viz-chart-tooltip")).toHaveTextContent(
      /^W3\s*Median\s*39\.0\s*Count\s*4$/,
    );
  });

  it("puts the lowest median first, and a row without a value last", () => {
    render(RidgelineChart, { options: { order: "median" } });

    expect(
      rows().map((row) => row.querySelector("text")?.textContent?.trim()),
    ).toEqual(["W3", "W1", "W2"]);
  });

  it("selects a row with its rows of data, and lets go of it", async () => {
    const onselect = vi.fn();
    render(RidgelineChart, { onselect });

    await fireEvent.click(rows()[2]);
    expect(onselect.mock.calls[0][0].rows).toHaveLength(4);
    expect(screen.getByRole("status")).toHaveTextContent("W3");
    await fireEvent.click(rows()[2]);
    expect(screen.getByRole("status")).toHaveTextContent(/^$/);
  });
});
