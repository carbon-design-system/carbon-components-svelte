import { render, screen } from "@testing-library/svelte";
import { user } from "../../utils/user";
import ChartNotes from "./ChartNotes.test.svelte";

const plot = () => screen.getByRole("slider", { name: "Latency" });
const goTo = async (minute: number) => {
  plot().focus();
  await user.keyboard(`{Home}{ArrowRight>${minute}/}`);
};
const tooltip = () => document.querySelector(".bx--viz-chart-tooltip");
const markers = () => screen.getByTestId("anomalies").querySelectorAll("path");

/** The marks that come after the hovered point, so they are drawn over it. */
const marksOnTop = (mark: string) => {
  const dot = document.querySelector(".bx--viz-line__point--hover") as Element;
  return [...document.querySelectorAll(mark)].filter(
    (node) =>
      dot.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING,
  );
};

describe("ChartAnnotations", () => {
  const items = [{ x: 2, y: 60, label: "Deploy" }];

  it("says a note in the description, and at its x", async () => {
    const { rerender } = render(ChartNotes, { items });

    expect(screen.getByTestId("annotations")).toHaveTextContent("Deploy");
    expect(plot()).toHaveAccessibleDescription(/Deploy: 2, 60\.$/);

    await goTo(2);
    expect(plot()).toHaveAttribute("aria-valuetext", "2: 60, Deploy");
    expect(tooltip()).toHaveTextContent("Deploy");

    await goTo(3);
    expect(plot()).toHaveAttribute("aria-valuetext", "3: 42");
    expect(tooltip()).not.toHaveTextContent("Deploy");

    await rerender({ items: null });
    expect(plot()).not.toHaveAccessibleDescription(/Deploy/);
  });

  it("draws a mark over the hovered point, only while it is there", async () => {
    render(ChartNotes, { items, when: (row) => row.minute === 2 });

    await goTo(2);
    expect(marksOnTop(".bx--viz-annotations__point")).toHaveLength(1);
    expect(marksOnTop(".bx--viz-anomalies__marker")).toHaveLength(1);

    await goTo(3);
    expect(marksOnTop(".bx--viz-annotations__point")).toHaveLength(0);
    expect(marksOnTop(".bx--viz-anomalies__marker")).toHaveLength(0);
  });

  it("keeps a note above the data inside the plot", () => {
    render(ChartNotes, { items: [{ x: 2, y: 200, label: "Limit" }] });

    const point = screen.getByTestId("annotations").querySelector("circle");
    expect(Number(point?.getAttribute("cy"))).toBeGreaterThanOrEqual(0);
  });
});

describe("ChartAnomalies", () => {
  it("marks the values that `when` picks, and says so", async () => {
    render(ChartNotes, { when: (row) => row.ms > 50 });

    expect(markers()).toHaveLength(1);
    expect(plot()).toHaveAccessibleDescription(/Anomaly: 2, 60\.$/);

    await goTo(2);
    expect(plot()).toHaveAttribute("aria-valuetext", "2: 60, Anomaly");
    expect(tooltip()).toHaveTextContent("Anomaly");
  });

  it("says which series is odd", async () => {
    render(ChartNotes, {
      hosts: ["web", "api"],
      when: (row) => row.ms === 60,
    });

    await goTo(2);
    expect(plot()).toHaveAttribute(
      "aria-valuetext",
      "2: web 60, Anomaly, api 61",
    );
  });

  it("only counts them where they are many", () => {
    render(ChartNotes, { when: () => true });

    expect(markers()).toHaveLength(7);
    expect(plot()).toHaveAccessibleDescription(/Anomaly: 7\.$/);
  });
});
