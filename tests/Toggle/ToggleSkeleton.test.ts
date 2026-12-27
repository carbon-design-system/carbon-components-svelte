import { render, screen } from "@testing-library/svelte";
import ToggleSkeleton from "carbon-components-svelte/Toggle/ToggleSkeleton.svelte";
import ToggleSkeletonSlot from "./ToggleSkeleton.slot.test.svelte";

describe("ToggleSkeleton", () => {
  it("supports custom label slot", () => {
    render(ToggleSkeletonSlot);

    const customLabel = screen.getByText("Custom label content");
    expect(customLabel).toBeInTheDocument();
  });

  it("uses empty aria-label when passed (nullish coalescing)", () => {
    render(ToggleSkeleton, { props: { "aria-label": "" } });
    const label = document.querySelector("label[aria-label]");
    expect(label).toHaveAttribute("aria-label", "");
  });
});
