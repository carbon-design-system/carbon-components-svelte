import { fireEvent, render, screen } from "@testing-library/svelte";
import { user } from "../../utils/user";
import AlluvialChart from "./AlluvialChart.test.svelte";

const slider = () => screen.getByRole("slider", { name: "Claims" });
const said = () => slider().getAttribute("aria-valuetext");
const ribbons = () =>
  Array.from(document.querySelectorAll(".bx--viz-flow__link"));
const colors = (selector: string) =>
  Array.from(document.querySelectorAll<SVGElement>(selector)).map((mark) =>
    mark.style.getPropertyValue("--bx-viz-color"),
  );

describe("AlluvialChart", () => {
  it("goes through the names, with what comes in and what goes out", async () => {
    const onhover = vi.fn();
    render(AlluvialChart, { onhover });
    expect(said()).toBe("4 names, 3 links.");
    expect(slider()).toHaveAccessibleDescription(
      "4 names, 3 links. Largest: Seal to Repaired, 9.",
    );

    slider().focus();
    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}");
    expect(said()).toBe("Seal: 9. From Customer 6, Installer 3. To Repaired 9");
    expect(onhover.mock.lastCall?.[0]).toEqual({
      kind: "name",
      name: "Seal",
      value: 9,
      incoming: 9,
      outgoing: 9,
    });
  });

  it("colors only where a flow starts, and what `colors` names", async () => {
    const { rerender } = render(AlluvialChart);
    const [customer, installer, seal, repaired] = colors(".bx--viz-flow__bar");
    expect(new Set([customer, installer, seal]).size).toBe(3);
    expect(repaired).toBe(seal);
    expect(colors(".bx--viz-flow__link")).toEqual([customer, installer, seal]);

    await rerender({ options: { colors: { Seal: "teal" } } });
    const pinned = colors(".bx--viz-flow__bar");
    expect(pinned[2]).not.toBe(seal);
    expect(pinned[3]).toBe(repaired);
  });

  it("colors a highlighted name and its flows, and turns the rest gray", async () => {
    const GRAY = "var(--cds-border-strong-01)";
    const grays = (selector: string) =>
      colors(selector).map((color) => color === GRAY);
    const { rerender } = render(AlluvialChart, {
      options: { highlight: ["Installer"] },
    });
    expect(grays(".bx--viz-flow__bar")).toEqual([true, false, true, true]);
    expect(grays(".bx--viz-flow__link")).toEqual([true, false, true]);

    // What leads to a name that matters is a part of it.
    await rerender({ options: { highlight: ["Repaired"] } });
    expect(grays(".bx--viz-flow__link")).toEqual([true, true, false]);

    await rerender({ options: { highlight: ["Repairs"] } });
    expect(grays(".bx--viz-flow__link")).toEqual([false, false, true]);
  });

  it("hovers a link with its rows", async () => {
    const onhover = vi.fn();
    render(AlluvialChart, { onhover });

    await fireEvent.mouseMove(ribbons()[1]);
    expect(onhover).toHaveBeenLastCalledWith({
      kind: "link",
      source: "Installer",
      target: "Seal",
      value: 3,
      rows: [{ from: "Installer", to: "Seal", n: 3 }],
    });
    expect(
      ribbons().map((path) =>
        path.classList.contains("bx--viz-flow__link--active"),
      ),
    ).toEqual([false, true, false]);
    await fireEvent.mouseLeave(ribbons()[1]);
    expect(onhover).toHaveBeenLastCalledWith(null);
  });

  it("shows what comes in and goes out of a name when they differ", async () => {
    const rows = () =>
      Array.from(
        document.querySelectorAll(".bx--viz-chart-tooltip__row"),
        (row) => row.textContent?.replace(/\s+/g, " ").trim(),
      );
    const data = [
      { from: "Shop", to: "Order", n: 40 },
      { from: "Order", to: "Paid", n: 36 },
    ];
    render(AlluvialChart, { options: { data } });
    slider().focus();
    await user.keyboard("{ArrowRight}");
    await vi.waitFor(() => expect(rows()).toEqual(["Shop 40"]));
    await user.keyboard("{ArrowRight}");
    await vi.waitFor(() => expect(rows()).toEqual(["In 40", "Out 36"]));
  });

  it("breaks a name in two lines beside a bar that is high enough", () => {
    const name = "Seal ring that was damaged when it came to the site";
    const lines = (n: number) => {
      const data = [
        { from: name, to: "Replaced", n },
        { from: "Motor", to: "Replaced", n: 100 },
        { from: "Replaced", to: "A", n: 100 },
        { from: "A", to: "B", n: 100 },
        { from: "B", to: "C", n: 100 },
      ];
      const { container, unmount } = render(AlluvialChart, {
        options: { data },
      });
      const texts = Array.from(
        container.querySelectorAll("g > .bx--viz-flow__name"),
        (text) => text.textContent ?? "",
      ).filter((text) => !/^(Replaced|Motor|[ABC])/.test(text));
      unmount();
      return texts;
    };
    expect(lines(100)).toHaveLength(2);
    expect(lines(100)[0]).toMatch(/^Seal ring/);
    expect(lines(2)).toHaveLength(1);
  });

  it("selects a name with Enter when `selectable`", async () => {
    const onselect = vi.fn();
    const { rerender } = render(AlluvialChart, { onselect });
    slider().focus();
    await user.keyboard("{ArrowRight}{Enter}");
    expect(onselect).not.toHaveBeenCalled();

    await rerender({ options: { selectable: true } });
    await user.keyboard("{Enter}");
    expect(onselect).toHaveBeenCalledTimes(1);
    expect(onselect.mock.lastCall?.[0]).toMatchObject({
      name: "Customer",
      links: [{ source: "Customer", target: "Seal", value: 6 }],
    });
    expect(screen.getByTestId("selected")).toHaveTextContent("Customer");
    expect(said()).toBe("Customer: 6, selected. To Seal 6");
    await user.keyboard("{Enter}");
    expect(screen.getByTestId("selected").textContent).toBe("");
  });

  it("says that it left out a flow that leads back, and lists it in the table", async () => {
    const data = [
      { from: "A", to: "B", n: 5 },
      { from: "B", to: "A", n: 2 },
    ];
    const { rerender } = render(AlluvialChart, { options: { data } });
    expect(ribbons()).toHaveLength(1);
    expect(slider()).toHaveAccessibleDescription(/ 1 flow back not shown\.$/);
    expect(document.querySelector(".bx--viz-chart__note")).toHaveTextContent(
      "1 flow back not shown",
    );

    await rerender({ options: { data, view: "table" } });
    expect(
      screen.getAllByRole("row").map((row) => row.textContent?.trim()),
    ).toHaveLength(3);
  });
});
