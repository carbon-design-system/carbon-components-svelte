import { render, screen } from "@testing-library/svelte";
import Sparkline from "./Sparkline.test.svelte";

describe("Sparkline", () => {
  it("exposes an accessible name when label is set", () => {
    render(Sparkline);

    expect(
      screen.getByRole("img", { name: "Requests per minute" }),
    ).toBeInTheDocument();
  });

  it("is decorative when label is unset", () => {
    render(Sparkline);

    const svg = screen.getByTestId("unlabelled");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).not.toHaveAttribute("role");
  });

  it("renders a line path starting with M", () => {
    render(Sparkline);

    const path = screen
      .getByTestId("line")
      .querySelector("path.bx--sparkline__line");
    expect(path).not.toBeNull();
    expect(path?.getAttribute("d")).toMatch(/^M/);
  });

  it("dashes the tail from forecastFrom and joins it to the solid line", () => {
    render(Sparkline);

    const lines = screen
      .getByTestId("forecast")
      .querySelectorAll("path.bx--sparkline__line");
    expect(lines).toHaveLength(2);
    expect(lines[1]).toHaveClass("bx--sparkline__line--forecast");
    const end = lines[0].getAttribute("d")?.split("L").pop();
    const start = lines[1].getAttribute("d")?.slice(1).split("L")[0];
    expect(end).toBe(start);
  });

  it("renders an area path when fill is set", () => {
    render(Sparkline);

    expect(
      screen.getByTestId("line-fill").querySelector(".bx--sparkline__area"),
    ).not.toBeNull();
  });

  it("renders one rect per value for the bar kind", () => {
    render(Sparkline);

    const rects = screen.getByTestId("bar").querySelectorAll("rect");
    expect(rects).toHaveLength(7);
  });

  it("renders an svg with no path for empty values", () => {
    render(Sparkline);

    const svg = screen.getByTestId("empty");
    expect(svg.querySelector("path")).toBeNull();
    expect(svg.querySelector("rect")).toBeNull();
  });

  it("marks the last value that isn't missing", () => {
    render(Sparkline);

    // Four slots over 95 units, from 2.5: the third is at 65.83.
    expect(
      screen
        .getByTestId("end-point")
        .querySelector(".bx--sparkline__end")
        ?.getAttribute("d"),
    ).toBe("M65.83,2.5l0,0");
    expect(
      screen.getByTestId("line").querySelector(".bx--sparkline__end"),
    ).toBeNull();
  });

  it("sets the series color on --bx-viz-color", () => {
    render(Sparkline);

    expect(
      screen
        .getByTestId("categorical")
        .style.getPropertyValue("--bx-viz-color"),
    ).toBe("var(--cds-viz-cat-03)");
    expect(
      screen
        .getByTestId("custom-color")
        .style.getPropertyValue("--bx-viz-color"),
    ).toBe("rebeccapurple");
  });

  it("breaks the line and the area at a missing value", () => {
    render(Sparkline);

    const svg = screen.getByTestId("gap-line");
    const line = svg.querySelector("path.bx--sparkline__line");
    const area = svg.querySelector("path.bx--sparkline__area");
    expect(line?.getAttribute("d")?.match(/M/g)).toHaveLength(2);
    expect(area?.getAttribute("d")?.match(/Z/g)).toHaveLength(2);
  });

  it("leaves an empty slot for a missing bar", () => {
    render(Sparkline);

    expect(screen.getByTestId("gap-bar").querySelectorAll("rect")).toHaveLength(
      4,
    );
  });

  it("paints a single value as a dot", () => {
    render(Sparkline);

    expect(
      screen
        .getByTestId("single")
        .querySelector("path.bx--sparkline__line")
        ?.getAttribute("d"),
    ).toMatch(/l0,0$/);
  });
});
