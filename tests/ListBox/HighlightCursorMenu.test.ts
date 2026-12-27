import { render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import HighlightCursorMenu from "./HighlightCursorMenu.test.svelte";

const HIGHLIGHT = "bx--list-box__menu-item--highlighted";

const option = (name: string) => screen.getByRole("option", { name });

describe("ListBoxMenu highlight cursor", () => {
  it("highlights only the option whose id matches highlightedId", async () => {
    const { rerender } = render(HighlightCursorMenu, {
      props: { highlightedId: "hl-a" },
    });
    await tick();

    expect(option("Alpha")).toHaveClass(HIGHLIGHT);
    expect(option("Beta")).not.toHaveClass(HIGHLIGHT);

    rerender({ highlightedId: "hl-b" });
    await tick();

    expect(option("Alpha")).not.toHaveClass(HIGHLIGHT);
    expect(option("Beta")).toHaveClass(HIGHLIGHT);
  });

  it("moves the highlight class off an active option with the cursor", async () => {
    const { rerender } = render(HighlightCursorMenu, {
      props: { highlightedId: "hl-c" },
    });
    await tick();

    rerender({ highlightedId: "hl-a" });
    await tick();

    expect(option("Gamma")).not.toHaveClass(HIGHLIGHT);
    expect(option("Gamma")).toHaveClass("bx--list-box__menu-item--active");
    expect(option("Alpha")).toHaveClass(HIGHLIGHT);
  });
});
