import { render, screen } from "@testing-library/svelte";
import { user } from "../../utils/user";
import TileGridMap from "./TileGridMap.test.svelte";

const slider = () => screen.getByRole("slider", { name: "Orders" });
const said = () => slider().getAttribute("aria-valuetext");
const tiles = () => Array.from(document.querySelectorAll(".bx--viz-tile"));
const tile = (id: string) =>
  tiles().find((node) => node.textContent?.trim().startsWith(id)) as Element;
const halls = [
  { id: "H1", label: "Hall 1", row: 0, column: 0 },
  { id: "H2", label: "Hall 2", row: 0, column: 1 },
];

describe("TileGridMap", () => {
  it("goes from tile to tile as they stand", async () => {
    render(TileGridMap);
    slider().focus();
    await user.keyboard("{ArrowDown}");
    expect(said()).toBe("Alaska: No data");
    await user.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
    expect(said()).toBe("California: 900");
    await user.keyboard("{ArrowRight}");
    expect(said()).toBe("Utah: No data");
    await user.keyboard("{ArrowUp}");
    expect(said()).toBe("Nevada: No data");
  });

  it("selects a tile on a click when `selectable`", async () => {
    const onselect = vi.fn();
    render(TileGridMap, { options: { selectable: true }, onselect });
    await user.click(tile("TX"));
    expect(onselect).toHaveBeenCalledWith({
      id: "TX",
      label: "Texas",
      value: 300,
      rows: [{ state: "TX", orders: 300 }],
      originalEvent: expect.any(Event),
    });
    expect(screen.getByTestId("selected")).toHaveTextContent("TX");
    await user.click(tile("TX"));
    expect(screen.getByTestId("selected").textContent).toBe("");
  });

  it("writes all values where they fit, or none", async () => {
    const { rerender } = render(TileGridMap, {
      options: {
        layout: halls,
        data: [
          { state: "H1", orders: 5 },
          { state: "H2", orders: null },
        ],
      },
    });
    expect(tiles().map((node) => node.textContent?.trim())).toEqual([
      expect.stringMatching(/^H1\s*5$/),
      "H2",
    ]);

    await rerender({
      options: {
        layout: halls,
        data: [
          { state: "H1", orders: 5 },
          { state: "H2", orders: 7 },
        ],
        format: (value: number) =>
          value === 7 ? "far too long for a tile" : String(value),
      },
    });
    expect(tiles().map((node) => node.textContent?.trim())).toEqual([
      "H1",
      "H2",
    ]);
  });
});
