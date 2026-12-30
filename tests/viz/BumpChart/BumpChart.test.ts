import { fireEvent, render, screen } from "@testing-library/svelte";
import { user } from "../../utils/user";
import BumpChart from "./BumpChart.test.svelte";

const slider = () => screen.getByRole("slider", { name: "Leaderboard" });
const lines = () =>
  Array.from(document.querySelectorAll<SVGGElement>(".bx--viz-trace"));
const textsOf = (parent: ParentNode, selector: string) =>
  Array.from(parent.querySelectorAll(selector)).map((node) =>
    node.textContent?.trim(),
  );
const cells = () =>
  Array.from(screen.getByRole("table").querySelectorAll("tr")).map((row) =>
    Array.from(row.children).map((cell) => cell.textContent?.trim()),
  );

const weeks = (count: number) =>
  Array.from({ length: count }, (_, i) =>
    ["Ada", "Bell"].map((team, j) => ({
      week: `Week ${i + 1}`,
      team,
      rank: ((i + j) % 2) + 1,
    })),
  ).flat();

describe("BumpChart", () => {
  it("writes the rank in every dot", () => {
    render(BumpChart);

    expect(textsOf(lines()[0], ".bx--viz-trace__rank")).toEqual([
      "1",
      "2",
      "3",
    ]);
    expect(textsOf(lines()[0], ".bx--viz-trace__name")).toEqual(["Ada", "Ada"]);
  });

  it("keeps the first and the last dot, and some periods, where they would touch", () => {
    render(BumpChart, { data: weeks(30) });

    expect(textsOf(lines()[0], ".bx--viz-trace__rank")).toEqual(["1", "2"]);
    const periods = textsOf(document, ".bx--viz-traces__period");
    expect(periods.length).toBeLessThan(15);
    expect(periods[0]).toBe("Week 1");
    expect(periods[periods.length - 1]).toBe("Week 30");
  });

  it("ranks by value without a rank, and writes both in the table", async () => {
    render(BumpChart, {
      data: [
        { week: "W1", team: "Ada", points: 10 },
        { week: "W1", team: "Bell", points: 30 },
        { week: "W2", team: "Ada", points: 40 },
      ],
      options: { rank: undefined, y: "points", toolbar: true },
    });

    expect(textsOf(lines()[0], ".bx--viz-trace__rank")).toEqual(["2", "1"]);
    await user.click(screen.getByRole("button", { name: "Show as table" }));
    expect(cells()).toEqual([
      ["Team", "W1", "W2"],
      ["Ada", "2 (10)", "1 (40)"],
      ["Bell", "1 (30)", "–"],
    ]);
  });

  it("goes down the last ranks with the keys, and says how far each moved", async () => {
    const onhover = vi.fn();
    render(BumpChart, { onhover });

    expect(slider()).toHaveAccessibleDescription(
      "3 lines, W1 to W3. Largest rise: 1 place, Bell. Largest fall: 2 places, Ada.",
    );
    slider().focus();
    await user.keyboard("{ArrowDown}");
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "Bell: rank 2 W1, rank 1 W3, up 1",
    );
    expect(onhover).toHaveBeenLastCalledWith(
      expect.objectContaining({ series: "Bell", start: 2, end: 1, change: 1 }),
    );
    await user.keyboard("{End}");
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "Ada: rank 1 W1, rank 3 W3, down 2",
    );
    slider().blur();
    expect(onhover).toHaveBeenLastCalledWith(null);
  });

  it("selects a line with all its points", async () => {
    const onselect = vi.fn();
    render(BumpChart, { onselect });

    await fireEvent.click(lines()[2]);
    expect(onselect).toHaveBeenCalledWith(
      expect.objectContaining({
        series: "Cray",
        points: [
          expect.objectContaining({ period: "W1", rank: 3 }),
          expect.objectContaining({ period: "W2", rank: 3 }),
          expect.objectContaining({ period: "W3", rank: 2 }),
        ],
      }),
    );
    expect(screen.getByRole("status")).toHaveTextContent("Cray");
  });
});
