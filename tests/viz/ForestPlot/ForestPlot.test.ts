import { fireEvent, render, screen } from "@testing-library/svelte";
import { user } from "../../utils/user";
import ForestPlot from "./ForestPlot.test.svelte";

const slider = () => screen.getByRole("slider", { name: "Trials" });
const rows = () =>
  Array.from(document.querySelectorAll<SVGGElement>(".bx--viz-forest__row"));
const textsOf = (row: Element) =>
  Array.from(row.querySelectorAll("text")).map((node) =>
    node.textContent?.trim(),
  );
const cells = () =>
  Array.from(screen.getByRole("table").querySelectorAll("tr")).map((row) =>
    Array.from(row.children).map((cell) => cell.textContent?.trim()),
  );

describe("ForestPlot", () => {
  it("writes the same decimals in every row, with a minus sign", () => {
    render(ForestPlot);

    expect(rows().map(textsOf)).toEqual([
      ["Seals", "−2.4", "−3.1 to −2.0"],
      ["Stroke", "−0.9", "−2.0 to 0.2"],
      ["Feed", "1.0", ""],
    ]);
  });

  it("writes only the estimate in a narrow chart", () => {
    render(ForestPlot, { options: { width: 320 } });

    expect(textsOf(rows()[0])).toEqual(["Seals", "−2.4"]);
  });

  it("leaves out the ranges, then shortens the names, to keep the plot readable", () => {
    const row = { change: -2.41, lo: -3.12, hi: -1.75, parts: 1 };
    const name = "A second operator at the press in the night";
    render(ForestPlot, {
      data: [{ ...row, trial: name }],
      options: { width: 427 },
    });
    const [label, ...values] = textsOf(rows()[0]);
    expect(values).toEqual(["−2.41"]);
    expect(label).not.toBe(name);
  });

  it("writes the ranges in the same width when the names are short", () => {
    render(ForestPlot, { options: { width: 427 } });

    expect(textsOf(rows()[0])).toEqual(["Seals", "−2.4", "−3.1 to −2.0"]);
  });

  it("says the estimate, the range and the weight in the tooltip", async () => {
    render(ForestPlot, {
      options: {
        weight: "parts",
        width: 320,
        overall: { estimate: -1.2, lo: -1.8, hi: -0.6 },
      },
    });
    const tooltip = () => document.querySelector(".bx--viz-chart-tooltip");

    slider().focus();
    await user.keyboard("{ArrowDown}");
    expect(tooltip()).toHaveTextContent(
      /^Seals\s*Estimate\s*−2\.4\s*Range\s*−3\.1 to −2\.0\s*Weight\s*400$/,
    );
  });

  it("fills the marker of a row whose range leaves the value of no effect out", () => {
    render(ForestPlot);

    expect(
      rows().map((row) => row.classList.contains("bx--viz-forest__row--clear")),
    ).toEqual([true, false, false]);
  });

  it("goes down the rows with the keys, and says the overall row up front", async () => {
    render(ForestPlot, {
      options: { overall: { estimate: -1.2, lo: -1.8, hi: -0.6 } },
    });

    expect(slider()).toHaveAccessibleDescription(
      "3 rows. Highest: 1.0, Feed. Lowest: −2.4, Seals. Overall: −1.2, −1.8 to −0.6, excludes 0.",
    );
    slider().focus();
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "Stroke: −0.9, −2.0 to 0.2, includes 0",
    );
    await user.keyboard("{ArrowDown}");
    expect(slider()).toHaveAttribute("aria-valuetext", "Feed: 1.0");
  });

  it("writes a weight without the format of the estimates", () => {
    render(ForestPlot, {
      options: {
        view: "table",
        weight: "parts",
        format: { signDisplay: "exceptZero" },
        overall: { estimate: 0.4, lo: 0, hi: 0.8, label: "All" },
      },
    });

    expect(cells()).toEqual([
      ["Trial", "Estimate", "Low", "High", "Weight"],
      ["Seals", "−2.4", "−3.1", "−2.0", "400"],
      ["Stroke", "−0.9", "−2.0", "+0.2", "100"],
      ["Feed", "+1.0", "–", "–", "1.2K"],
      ["All", "+0.4", "0.0", "+0.8", "–"],
    ]);
  });

  it("selects a row, also where two share a name", async () => {
    const onselect = vi.fn();
    const twice = { trial: "Seals", change: 1, lo: 0, hi: 2, parts: 1 };
    render(ForestPlot, { onselect, data: [twice, { ...twice, change: 2 }] });

    await fireEvent.click(rows()[1]);
    expect(onselect.mock.calls[0][0]).toMatchObject({
      label: "Seals",
      estimate: 2,
      index: 1,
    });
    expect(
      document.querySelectorAll(".bx--viz-forest__band--selected"),
    ).toHaveLength(1);
  });
});
