import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { user } from "../../utils/user";
import SunburstChart from "./SunburstChart.test.svelte";

const slider = () => screen.getByRole("slider", { name: "Bundle" });
const arcs = () =>
  Array.from(document.querySelectorAll<SVGPathElement>(".bx--viz-rings__arc"));
const lit = () =>
  arcs().flatMap((arc, i) =>
    arc.classList.contains("bx--viz-rings__arc--lit") ? [i] : [],
  );
const center = () =>
  Array.from(document.querySelectorAll("svg text tspan")).map(
    (node) => node.textContent,
  );
const rows = () =>
  screen
    .getAllByRole("button")
    .map((button) => button.textContent?.replace(/\s+/g, " ").trim());
const cells = () =>
  Array.from(screen.getByRole("table").querySelectorAll("tr")).map((row) =>
    Array.from(row.children).map((cell) => cell.textContent?.trim()),
  );

// The arcs, in order.
const [SRC, CHARTS, CORE, VENDOR] = [0, 1, 2, 3];

describe("SunburstChart", () => {
  it("has the whole in the center, and a row per branch with its value", () => {
    render(SunburstChart);

    expect(arcs()).toHaveLength(7);
    expect(center()).toEqual(["bundle", "1.2K"]);
    expect(rows()).toEqual(["src 640", "vendor 380", "assets 180"]);
  });

  it("has no values in a legend below the rings", () => {
    render(SunburstChart, { options: { legendPosition: "bottom" } });

    expect(rows()).toEqual(["src", "vendor", "assets"]);
  });

  it("lights the branch of the row under the pointer or the focus", async () => {
    render(SunburstChart);

    const row = screen.getByRole("button", { name: /src/ });
    await fireEvent.mouseEnter(row);
    expect(lit()).toEqual([SRC, CHARTS, CORE]);
    await fireEvent.mouseLeave(row);
    expect(lit()).toEqual([]);
  });

  it("lights the way to an arc, and names it in the tooltip", async () => {
    render(SunburstChart);

    await fireEvent.mouseEnter(arcs()[CORE]);
    expect(lit()).toEqual([SRC, CORE]);
    await waitFor(() =>
      expect(
        document.querySelector(".bx--viz-chart-tooltip"),
      ).toHaveTextContent(/src\s*core\s*230 \(19%\)/),
    );
  });

  it("leaves a hidden branch out of the rings and the whole", async () => {
    const ontoggle = vi.fn();
    render(SunburstChart, { ontoggle });

    await user.click(screen.getByRole("button", { name: /src/ }));
    expect(ontoggle).toHaveBeenCalledWith({ series: "src", hidden: true });
    expect(rows()).toEqual(["src", "vendor 380", "assets 180"]);
    expect(center()).toEqual(["bundle", "560"]);
    expect(arcs()).toHaveLength(4);
  });

  it("goes up from the center, and leaves the focus on the chart", async () => {
    render(SunburstChart, { root: "src" });

    expect(center()).toEqual(["src", "640"]);
    expect(arcs()).toHaveLength(2);

    await user.click(
      screen.getByRole("button", { name: "src, 640, Up to bundle" }),
    );
    expect(screen.getByTestId("root")).toHaveTextContent("none");
    expect(slider()).toHaveFocus();
    expect(screen.queryByRole("button", { name: /Up/ })).toBeNull();
  });

  it("stands in the center alone with nothing below it, and goes up", async () => {
    render(SunburstChart, { root: "vendor", options: { toolbar: true } });

    expect(center()).toEqual(["vendor", "380"]);
    expect(arcs()).toHaveLength(0);
    expect(slider()).toHaveAttribute("aria-valuetext", "vendor: 380");
    slider().focus();
    await user.keyboard("{ArrowRight}{Enter}");

    await user.click(screen.getByRole("button", { name: "Show as table" }));
    expect(cells().slice(1)).toEqual([["vendor", "1", "380", "100%"]]);
    await user.click(screen.getByRole("button", { name: "Show as chart" }));

    await user.click(screen.getByRole("button", { name: /Up to bundle/ }));
    expect(arcs()).toHaveLength(7);
  });

  it("has no data only without a value", async () => {
    const { rerender } = render(SunburstChart, {
      options: { data: [{ id: "a", parent: null, kb: 3 }] },
    });
    expect(center()).toEqual(["a", "3"]);
    expect(screen.queryByText("No data")).toBeNull();

    await rerender({ options: { data: [{ id: "a", parent: null }] } });
    expect(screen.getByText("No data")).toBeInTheDocument();
  });

  it("goes up from one of several tops to all of them", async () => {
    render(SunburstChart, {
      root: "a",
      options: {
        data: [
          { id: "a", parent: null },
          { id: "a1", parent: "a", kb: 3 },
          { id: "b", parent: null, kb: 5 },
        ],
      },
    });

    await user.click(screen.getByRole("button", { name: "a, 3, Up" }));
    expect(arcs()).toHaveLength(3);
    expect(center()).toEqual(["8"]);
  });

  it("draws as many rings as `maxDepth`, with one top or several", async () => {
    const { rerender } = render(SunburstChart, { options: { maxDepth: 1 } });
    expect(arcs()).toHaveLength(3);

    await rerender({
      options: {
        maxDepth: 1,
        data: [
          { id: "a", parent: null },
          { id: "a1", parent: "a", kb: 3 },
          { id: "b", parent: null, kb: 5 },
        ],
      },
    });
    expect(arcs()).toHaveLength(2);
  });

  it("says the way to an arc, and selects it", async () => {
    const onselect = vi.fn();
    render(SunburstChart, { options: { selectable: true }, onselect });

    slider().focus();
    await user.keyboard("{ArrowRight}{ArrowRight}{Enter}");
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "charts: 410, 34%, src, selected",
    );
    expect(onselect).toHaveBeenLastCalledWith(
      expect.objectContaining({
        id: "charts",
        value: 410,
        originalEvent: expect.any(Event),
      }),
    );
    expect(screen.getByTestId("selected")).toHaveTextContent("charts");
    await user.click(arcs()[VENDOR]);
    expect(screen.getByTestId("selected")).toHaveTextContent("vendor");
  });

  it("lists the ring, the value and the share in the table", async () => {
    render(SunburstChart, { options: { toolbar: true, maxDepth: 1 } });

    await user.click(screen.getByRole("button", { name: "Show as table" }));
    expect(cells()).toEqual([
      ["Name", "Level", "Value", "Share"],
      ["src", "1", "640", "53%"],
      ["vendor", "1", "380", "32%"],
      ["assets", "1", "180", "15%"],
    ]);
  });
});
