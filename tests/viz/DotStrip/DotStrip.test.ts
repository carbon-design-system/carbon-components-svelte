import { render, screen } from "@testing-library/svelte";
import DotStrip from "./DotStrip.test.svelte";

const parts = (id: string, name: string) =>
  Array.from(
    screen
      .getByTestId(id)
      .querySelectorAll<HTMLElement>(`.bx--viz-dot-strip__${name}`),
  );
const pcts = (elements: HTMLElement[]) =>
  elements.map((el) => el.style.getPropertyValue("--bx-viz-pct"));

describe("DotStrip", () => {
  it("names the image with the count, range, highlights and marker", () => {
    render(DotStrip);

    expect(
      screen.getByRole("img", {
        name: "Cost per run: count 3, range €1–€8, highlighted 1, marker €3",
      }),
    ).toBe(screen.getByTestId("basic"));
    expect(screen.getByTestId("translated")).toHaveAccessibleName(
      "Kosten: Anzahl 3, Bereich 1–8, hervorgehoben 1, Grenze 5",
    );
    expect(screen.getByTestId("empty")).toHaveAccessibleName(
      "No runs: count 0",
    );
  });

  it("is decorative without a label", () => {
    render(DotStrip);

    const root = screen.getByTestId("decorative");
    expect(root).toHaveAttribute("aria-hidden", "true");
    expect(root).not.toHaveAttribute("role");
  });

  it("places the dots, ticks and marker, and rings a clamped value", () => {
    render(DotStrip);

    const dots = parts("basic", "dot");
    expect(pcts(dots)).toEqual(["25", "50", "100"]);
    expect(pcts(parts("basic", "tick"))).toEqual(["25", "50"]);
    expect(pcts(parts("basic", "marker"))).toEqual(["75"]);
    expect(dots[1]).not.toHaveClass("bx--viz-dot-strip__dot--outside");
    expect(dots[2]).toHaveClass(
      "bx--viz-dot-strip__dot--outside",
      "bx--viz-dot-strip__dot--highlighted",
    );
  });
});
