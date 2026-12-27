import { fireEvent, render, screen } from "@testing-library/svelte";
import ThresholdSlider from "carbon-components-svelte/viz/ThresholdSlider/ThresholdSlider.svelte";
import { flushMacrotask } from "../../utils/flush-macrotask";
import ThresholdSliderTest from "./ThresholdSlider.test.svelte";

describe("ThresholdSlider", () => {
  const props = {
    labelText: "BIC replaced",
    bins: [
      { x0: 50, x1: 60, count: 1 },
      { x0: 60, x1: 80, count: 4 },
      { x0: 80, x1: 100, count: 9 },
    ],
    value: 80,
    format: (value: number) => (value === 100 ? "Never" : `${value}%`),
  };

  it("says the limit in words, and the one in use", async () => {
    const { rerender } = render(ThresholdSlider, props);
    const slider = screen.getByRole("slider", { name: "BIC replaced" });
    expect(slider).toHaveAttribute("aria-valuetext", "80%");
    expect(slider).not.toHaveAttribute("aria-describedby");

    await rerender({ value: 100, from: 80 });
    expect(slider).toHaveAttribute("aria-valuetext", "Never");
    expect(slider).toHaveAccessibleDescription("In use: 80%");
  });

  it("names the slider, not its wrapper, with a consumer's label", () => {
    render(ThresholdSlider, {
      ...props,
      labelText: "",
      "aria-label": "Limit",
      "data-testid": "root",
    });

    expect(screen.getByRole("slider", { name: "Limit" })).toBeInTheDocument();
    expect(screen.getByTestId("root")).not.toHaveAttribute("aria-label");
  });

  it.each([
    ["above", ["80"]],
    ["below", ["50", "60"]],
  ] as const)("fills what is %s the limit", (side, filled) => {
    const { container } = render(ThresholdSlider, {
      ...props,
      side,
      marks: [{ x: 79.9 }, { x: 80 }],
    });
    const isFull = (selector: string) =>
      Array.from(container.querySelectorAll(selector), (node) =>
        node.className.includes("--through"),
      );

    expect(isFull(".bx--viz-limit__bar")).toEqual(
      ["50", "60", "80"].map((x) => (filled as readonly string[]).includes(x)),
    );
    expect(isFull(".bx--viz-limit__mark")).toEqual(
      side === "above" ? [false, true] : [true, false],
    );
  });

  it("has no slider when it can only be read", () => {
    render(ThresholdSlider, { ...props, readonly: true });

    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
    const value = screen.getByText("80%", { selector: "span > bdi" });
    expect(value.closest("[aria-hidden]")).toBeNull();
  });

  it("submits the limit, not the step", () => {
    const { container } = render(ThresholdSlider, { ...props, name: "limit" });

    expect(container.querySelector("input[name=limit]")).toHaveValue("80");
  });

  it("draws a case at the last edge like the last bar", async () => {
    const { container, rerender } = render(ThresholdSlider, {
      ...props,
      value: 100,
      marks: [{ x: 100 }],
    });
    const full = () => container.querySelectorAll("[class*='--through']");
    expect(full()).toHaveLength(0);
    await rerender({ side: "below" });
    // The three bars and the mark.
    expect(full()).toHaveLength(4);
  });

  it("puts the input back on a limit that the page or a form keeps", async () => {
    render(ThresholdSliderTest, { ...props, max: 80 });
    const slider = screen.getByRole<HTMLInputElement>("slider");
    await fireEvent.input(slider, { target: { value: "3" } });
    await flushMacrotask();
    expect(slider).toHaveAttribute("aria-valuetext", "80%");
    expect(slider.value).toBe("2");

    screen.getByRole<HTMLFormElement>("form").reset();
    await flushMacrotask();
    expect(slider.value).toBe("2");
  });
});
