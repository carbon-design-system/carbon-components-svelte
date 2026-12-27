import { render, screen } from "@testing-library/svelte";
import { expectMouseEvents, mouseHandlers } from "../utils/mouse-events";
import SkeletonIcon from "./SkeletonIcon.test.svelte";

describe("SkeletonIcon", () => {
  it("should render with default props", () => {
    render(SkeletonIcon);

    const element = screen.getByTestId("skeleton-icon");
    expect(element).toHaveAttribute("class", "bx--skeleton__placeholder");
    expect(element).toHaveStyle({ width: "16px", height: "16px" });
  });

  it("should render with a numeric size", () => {
    render(SkeletonIcon, {
      props: { size: 24 },
    });

    const element = screen.getByTestId("skeleton-icon");
    expect(element).toHaveStyle({ width: "24px", height: "24px" });
  });

  it("should handle mouse events", async () => {
    const handlers = mouseHandlers();
    render(SkeletonIcon, { props: handlers });

    const element = screen.getByTestId("skeleton-icon");

    await expectMouseEvents(element, handlers);
  });

  it("should render the AI variant with the icon class", () => {
    render(SkeletonIcon, { props: { ai: true, size: 24 } });

    const element = screen.getByTestId("skeleton-icon");
    expect(element).toHaveClass(
      "bx--skeleton__placeholder",
      "bx--skeleton__icon--ai",
    );
    expect(element).not.toHaveClass("bx--skeleton__placeholder--ai");
    expect(element).toHaveStyle({ width: "24px", height: "24px" });
  });

  it("should keep additional classes on the AI variant", () => {
    render(SkeletonIcon, { props: { ai: true, class: "custom-class" } });

    const element = screen.getByTestId("skeleton-icon");
    expect(element).toHaveClass(
      "bx--skeleton__placeholder",
      "bx--skeleton__icon--ai",
      "custom-class",
    );
  });
});
