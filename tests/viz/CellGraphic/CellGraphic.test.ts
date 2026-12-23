import { render, screen } from "@testing-library/svelte";
import CellGraphic from "./CellGraphic.test.svelte";

const percentOf = (id: string, selector: string) =>
  Number(
    screen
      .getByTestId(id)
      .querySelector<HTMLElement>(selector)
      ?.style.getPropertyValue("--bx-viz-pct"),
  );

const scale = (id: string) =>
  [
    ...screen.getByTestId(id).querySelectorAll(".bx--scale-header__scale bdi"),
  ].map((part) => part.textContent);

describe("CellGraphic", () => {
  beforeEach(() => {
    render(CellGraphic);
  });

  it("writes the last value of a trend and what the line shows", () => {
    const cell = screen.getByTestId("trend");
    expect(cell.querySelector("bdi")).toHaveTextContent("1,240");
    expect(cell).toHaveTextContent("1,240, highest 1,240");
    expect(cell.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("draws a bar on the scale of the column", () => {
    expect(percentOf("over", ".bx--viz-target__measure")).toBeCloseTo(86.67, 1);
    expect(percentOf("over", ".bx--viz-target__goal")).toBeCloseTo(66.67, 1);
    expect(percentOf("change", ".bx--viz-variance__bar")).toBeCloseTo(91.67, 1);
  });

  it("doesn't write a small share as nothing", () => {
    expect(screen.getByTestId("share")).toHaveTextContent("<1%");
  });

  it("flags a number over the limit, not one at it", () => {
    const over = screen.getByTestId("over");
    expect(over).toHaveClass("bx--cell-graphic--over");
    expect(over).toHaveTextContent("130%, over budget");

    const atLimit = screen.getByTestId("at-limit");
    expect(atLimit).not.toHaveClass("bx--cell-graphic--over");
    expect(atLimit.textContent?.trim()).toBe("100%");
  });

  it("writes the sign of a change", () => {
    expect(screen.getByTestId("change")).toHaveTextContent("+5.5%");
  });

  it("writes a dash for a missing number", () => {
    expect(screen.getByTestId("missing")).toHaveTextContent("–");
  });

  it("shows only the number with hideGraphic", () => {
    const cell = screen.getByTestId("number-only");
    expect(cell).toHaveTextContent("3");
    expect(cell.querySelector(".bx--cell-graphic__graphic")).toBeNull();
  });
});

describe("ScaleHeader", () => {
  it("writes the ends of the scale, and the limit or zero where it is", () => {
    render(CellGraphic);

    expect(scale("trend-header")).toEqual(["Jan", "Dec"]);
    expect(scale("share-header")).toEqual(["0", "30%"]);
    expect(scale("target-header")).toEqual(["0", "100%", ""]);
    expect(percentOf("target-header", ".bx--scale-header__mark")).toBe(80);
    expect(scale("change-header")).toEqual(["-6%", "0", "+6%"]);
    expect(percentOf("change-header", ".bx--scale-header__mark")).toBe(50);
  });
});
