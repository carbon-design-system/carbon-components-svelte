import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { user } from "../../utils/user";
import IcicleChart from "./IcicleChart.test.svelte";

const slider = () => screen.getByRole("slider", { name: "Bundle" });
const blocks = () =>
  Array.from(document.querySelectorAll<SVGGElement>(".bx--viz-block"));
const textOf = (block: Element) =>
  Array.from(block.querySelectorAll("tspan"))
    .map((node) => node.textContent)
    .join(" ");
const named = (name: string) =>
  blocks().find((block) => textOf(block).startsWith(name)) as SVGGElement;
const colorOf = (name: string) =>
  named(name).style.getPropertyValue("--bx-viz-color");
/** The place of a block, as `[x, y, width, height]`. */
const boxOf = (name: string) => {
  const [x, y] = (
    named(name)
      .getAttribute("transform")
      ?.match(/[\d.]+/g) ?? []
  )
    .map(Number)
    .map(Math.round);
  const area = named(name).querySelector("rect") as SVGRectElement;
  return [
    x,
    y,
    Math.round(Number(area.getAttribute("width"))),
    Number(area.getAttribute("height")),
  ];
};
const cells = () =>
  Array.from(screen.getByRole("table").querySelectorAll("tr")).map((row) =>
    Array.from(row.children).map((cell) => cell.textContent?.trim()),
  );

describe("IcicleChart", () => {
  it("lays each level in a row, a line apart", () => {
    render(IcicleChart);

    expect(boxOf("bundle")).toEqual([0, 1, 640, 26]);
    expect(boxOf("src")).toEqual([0, 29, 340, 26]);
    expect(boxOf("vendor")).toEqual([342, 29, 201, 26]);
    expect(boxOf("charts")).toEqual([0, 57, 218, 26]);
  });

  it("drops the value before the name", () => {
    render(IcicleChart);

    expect(blocks().map(textOf)).toEqual([
      "bundle 1.2K",
      "src 640",
      "charts 410",
      "core 230",
      "vendor 380",
      "assets",
      "",
      "images",
    ]);
  });

  it("colors by branch, and leaves the whole without a color", () => {
    render(IcicleChart);

    expect(colorOf("bundle")).toBe("");
    expect(colorOf("charts")).toBe(colorOf("src"));
    expect(colorOf("vendor")).not.toBe(colorOf("src"));
  });

  it("has a legend only when a branch has no room for its name, or is hidden", async () => {
    const { rerender } = render(IcicleChart);
    const legend = () => screen.queryByRole("button", { name: "assets" });
    expect(legend()).toBeNull();

    await rerender({ options: { legend: true } });
    expect(legend()).toBeInTheDocument();

    await rerender({ options: {}, hidden: ["src"] });
    expect(legend()).toBeInTheDocument();
    expect(blocks().map(textOf)).toEqual([
      "bundle 560",
      "vendor 380",
      "assets 180",
      "styles",
      "images 120",
    ]);

    await rerender({
      hidden: [],
      options: {
        data: [
          { id: "all", parent: null },
          { id: "most", parent: "all", kb: 990 },
          { id: "assets", parent: "all", kb: 10 },
        ],
      },
    });
    expect(legend()).toBeInTheDocument();
  });

  it("keeps the steps above the root at full width", () => {
    render(IcicleChart, { root: "src" });

    expect(boxOf("bundle")).toEqual([0, 1, 640, 26]);
    expect(boxOf("src")).toEqual([0, 29, 640, 26]);
    expect(colorOf("src")).toBe("");
    expect(colorOf("charts")).not.toBe(colorOf("core"));
    expect(slider()).toHaveAccessibleDescription(
      "4 parts, 640 in all. Largest: charts, 410.",
    );
  });

  it("says the way to a block, and selects it", async () => {
    const onselect = vi.fn();
    render(IcicleChart, { options: { selectable: true }, onselect });

    slider().focus();
    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}{Enter}");
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "charts: 410, 34%, src, selected",
    );
    expect(onselect).toHaveBeenLastCalledWith(
      expect.objectContaining({
        id: "charts",
        depth: 2,
        value: 410,
        originalEvent: expect.any(Event),
      }),
    );
    expect(screen.getByTestId("selected")).toHaveTextContent("charts");
  });

  it("names what is above the block in the tooltip", async () => {
    const onhover = vi.fn();
    render(IcicleChart, { onhover });

    await fireEvent.mouseEnter(named("images"));
    expect(onhover).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "images", parent: "assets" }),
    );
    await waitFor(() =>
      expect(
        document.querySelector(".bx--viz-chart-tooltip"),
      ).toHaveTextContent(/assets\s*images\s*120 \(10%\)/),
    );
  });

  it("lists the level, the value and the share in the table", async () => {
    render(IcicleChart, { options: { toolbar: true, maxDepth: 1 } });

    await user.click(screen.getByRole("button", { name: "Show as table" }));
    expect(cells()).toEqual([
      ["Name", "Level", "Value", "Share"],
      ["bundle", "1", "1.2K", "100%"],
      ["src", "2", "640", "53%"],
      ["vendor", "2", "380", "32%"],
      ["assets", "2", "180", "15%"],
    ]);
  });
});
