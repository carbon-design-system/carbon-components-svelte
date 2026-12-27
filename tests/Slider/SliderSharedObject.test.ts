import { render, screen } from "@testing-library/svelte";
import SliderSharedObject from "./SliderSharedObject.test.svelte";

describe("Slider shared object binding", () => {
  it("does not trigger an infinite update loop when two sliders bind to the same object", () => {
    expect(() => render(SliderSharedObject)).not.toThrow();

    const sliders = screen.getAllByRole("slider");
    expect(sliders).toHaveLength(2);
    expect(sliders[0]).toHaveAttribute("aria-valuenow", "24");
    expect(sliders[1]).toHaveAttribute("aria-valuenow", "6");
  });
});
