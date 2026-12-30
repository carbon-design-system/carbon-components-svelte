import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { user } from "../../utils/user";
import MarimekkoChart from "./MarimekkoChart.test.svelte";

const slider = () => screen.getByRole("slider", { name: "By site" });
const blocks = () =>
  Array.from(document.querySelectorAll<SVGGElement>(".bx--viz-block"));
const textsOf = (selector: string) =>
  Array.from(document.querySelectorAll(selector)).map((node) =>
    Array.from(node.querySelectorAll("tspan"))
      .map((part) => part.textContent)
      .join(" "),
  );
const tooltip = () => document.querySelector(".bx--viz-chart-tooltip");

describe("MarimekkoChart", () => {
  it("names each column with its share, and writes the share in a block", () => {
    render(MarimekkoChart);

    expect(textsOf(".bx--viz-blocks__head")).toEqual([
      "Turin 40%",
      "Ghent 60%",
    ]);
    expect(textsOf(".bx--viz-block")).toEqual(["75%", "25%", "33%", "67%"]);
  });

  it("says the share of a block, and its value with `format`", async () => {
    const { rerender } = render(MarimekkoChart);

    expect(slider()).toHaveAccessibleDescription(
      "2 columns, 2 series. Widest: Ghent, 60%.",
    );
    slider().focus();
    await user.keyboard("{ArrowRight}");
    expect(slider()).toHaveAttribute("aria-valuetext", "Material: 75%, Turin");

    await rerender({ options: { format: { style: "decimal" } } });
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "Material: 3,000, 75%, Turin",
    );
  });

  it("names the column in the tooltip, and selects a block", async () => {
    const onhover = vi.fn();
    const onselect = vi.fn();
    render(MarimekkoChart, {
      options: { selectable: true },
      onhover,
      onselect,
    });

    await fireEvent.mouseEnter(blocks()[3]);
    expect(onhover).toHaveBeenLastCalledWith(
      expect.objectContaining({ x: "Ghent", series: "Parts", value: 4000 }),
    );
    await waitFor(() =>
      expect(tooltip()).toHaveTextContent(/^Ghent\s*Parts\s*67%$/),
    );

    await fireEvent.click(blocks()[3]);
    expect(screen.getByTestId("selected")).toHaveTextContent("Ghent/Parts");
    expect(onselect).toHaveBeenLastCalledWith(
      expect.objectContaining({
        id: "Ghent/Parts",
        columnShare: 0.6,
        originalEvent: expect.any(Event),
      }),
    );
  });

  it("lists a row per series, without the hidden ones", async () => {
    render(MarimekkoChart, {
      options: {
        toolbar: true,
        data: [
          { site: "Turin", kind: "Material", cost: 1 },
          { site: "Turin", kind: "Parts", cost: 3 },
          { site: "Turin", kind: "Freight", cost: 9 },
          { site: "Ghent", kind: "Parts", cost: 4 },
        ],
      },
      hidden: ["Freight"],
    });

    await user.click(screen.getByRole("button", { name: "Show as table" }));
    const rows = Array.from(
      screen.getByRole("table").querySelectorAll("tr"),
      (row) => Array.from(row.children, (cell) => cell.textContent?.trim()),
    );
    expect(rows).toEqual([
      ["Series", "Turin (50%)", "Ghent (50%)"],
      ["Material", "25%", "–"],
      ["Parts", "75%", "100%"],
    ]);
  });
});
