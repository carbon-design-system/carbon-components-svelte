import { render } from "@testing-library/svelte";
import { expectInlineStyle } from "../utils/inline-style";
import Stack from "./Stack.as.test.svelte";

describe("Stack as", () => {
  it("passes computed classes and rest props to the custom element", () => {
    const { container } = render(Stack, {
      props: {
        orientation: "horizontal",
        gap: 5,
        "data-testid": "custom-header",
        "aria-label": "Custom header stack",
      },
    });
    const header = container.querySelector("[data-testid='custom-header']");
    expect(header?.tagName).toBe("HEADER");
    expect(container.querySelector("div.bx--stack")).toBeNull();
    expect(header).toHaveClass(
      "bx--stack",
      "bx--stack-horizontal",
      "bx--stack-scale-5",
    );
    expect(header).toHaveAttribute("aria-label", "Custom header stack");
  });

  it("applies a custom gap value as an inline style, not a scale class", () => {
    const { container } = render(Stack, {
      props: { gap: "22px" },
    });
    const header = container.querySelector("header");
    expectInlineStyle(header, { gap: "22px" });
    expect(header?.className).not.toMatch(/bx--stack-scale-/);
  });
});
