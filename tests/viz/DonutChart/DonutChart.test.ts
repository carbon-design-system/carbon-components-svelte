import { render, screen, within } from "@testing-library/svelte";
import { user } from "../../utils/user";
import DonutChart from "./DonutChart.test.svelte";

const figure = () => screen.getByRole("figure");
const slices = () =>
  Array.from(
    document.querySelectorAll<SVGPathElement>(".bx--viz-donut__slice"),
  );
const items = () =>
  within(figure())
    .getAllByRole("listitem")
    .map((item) => item.textContent?.replace(/\s+/g, " ").trim());

describe("DonutChart", () => {
  it("lists every slice with its share, largest first", () => {
    render(DonutChart);

    expect(figure().querySelector("figcaption")).toHaveTextContent(
      "Sessions by device",
    );
    expect(items()).toEqual([
      "Desktop 52%",
      "Mobile 31%",
      "Tablet 11%",
      "TV 4%",
      "Watch 2%",
    ]);
    expect(slices()).toHaveLength(5);
  });

  it("writes shares that add up to 100%", () => {
    render(DonutChart, {
      data: [
        { device: "Desktop", sessions: 333 },
        { device: "Mobile", sessions: 333 },
        { device: "Tablet", sessions: 333 },
        { device: "TV", sessions: 1 },
      ],
    });

    expect(items()).toEqual([
      "Desktop 34%",
      "Mobile 33%",
      "Tablet 33%",
      "TV <1%",
    ]);
  });

  it("folds the smallest slices, also when a category has the fold's id", () => {
    render(DonutChart, {
      data: [
        { device: "other", sessions: 60 },
        { device: "Mobile", sessions: 20 },
        { device: "TV", sessions: 15 },
        { device: "Watch", sessions: 5 },
      ],
      options: { maxSlices: 3, valueType: "both" },
    });

    expect(items()).toEqual([
      "other 60 (60%)",
      "Mobile 20 (20%)",
      "Other 20 (20%)",
    ]);
  });

  it("names the slice under the pointer in the center, and dims the rest", async () => {
    const onhover = vi.fn();
    render(DonutChart, { onhover });
    expect(screen.getByTestId("center")).toHaveTextContent("100");

    await user.hover(slices()[1]);
    expect(screen.getByTestId("center")).toHaveTextContent("Mobile");
    expect(slices()[1]).toHaveClass("bx--viz-donut__slice--active");
    expect(onhover).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "Mobile", value: 31 }),
    );

    await user.hover(within(figure()).getByText("Tablet"));
    expect(screen.getByTestId("center")).toHaveTextContent("Tablet");
  });

  it("selects with one tab stop and arrow keys, or by a click on the ring", async () => {
    const onselect = vi.fn();
    render(DonutChart, { onselect, options: { selectable: true } });
    const buttons = within(figure()).getAllByRole("button");
    expect(buttons.map((button) => button.tabIndex)).toEqual([
      0, -1, -1, -1, -1,
    ]);

    await user.tab();
    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    expect(buttons[2]).toHaveFocus();
    expect(buttons[2]).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("selected")).toHaveTextContent("Tablet");
    expect(onselect.mock.calls[0][0]).toMatchObject({
      slice: { id: "Tablet", rows: [{ device: "Tablet", sessions: 11 }] },
    });

    await user.click(slices()[0]);
    expect(buttons[0]).toHaveAttribute("aria-pressed", "true");
    await user.click(slices()[0]);
    expect(buttons[0]).toHaveAttribute("aria-pressed", "false");
  });

  it("keeps the legend in view when it is the way to select", () => {
    render(DonutChart, { options: { legend: false, selectable: true } });
    expect(within(figure()).getByRole("list")).not.toHaveClass(
      "bx--visually-hidden",
    );
  });

  it("grays every category but the highlighted ones", () => {
    render(DonutChart, { options: { highlight: ["Mobile"] } });
    const colors = slices().map((slice) =>
      slice.style.getPropertyValue("--bx-viz-color"),
    );
    expect(colors[0]).toBe("var(--cds-border-strong-01)");
    expect(colors[1]).not.toBe(colors[0]);
    expect(new Set(colors).size).toBe(2);
  });

  it("draws an empty ring when every value is zero", () => {
    render(DonutChart, { data: [{ device: "Desktop", sessions: 0 }] });
    expect(slices()).toEqual([]);
    expect(document.querySelector(".bx--viz-donut__track")).not.toBeNull();
    expect(items()).toEqual(["Desktop 0%"]);
  });

  it.each([
    { name: "no data", props: { data: [] }, text: "No data" },
    {
      name: "an error",
      props: { options: { error: true } },
      text: "Could not load this chart",
    },
  ])("says so with $name", ({ props, text }) => {
    render(DonutChart, props);
    expect(within(figure()).getByText(text)).toBeInTheDocument();
    expect(slices()).toEqual([]);
  });
});
