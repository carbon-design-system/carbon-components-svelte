import { render, screen, waitFor } from "@testing-library/svelte";
import Prose from "./Prose.test.svelte";
import ProseDeferHeights from "./ProseDeferHeights.test.svelte";

describe("Prose", () => {
  it("renders a div with the base class and the slotted markup", () => {
    render(Prose);

    const prose = screen.getByTestId("prose");
    expect(prose.tagName).toBe("DIV");
    expect(prose).toHaveClass("bx--prose", "custom");
    expect(prose).not.toHaveClass("bx--prose--compact");
    expect(prose).not.toHaveClass("bx--prose--expressive");
    expect(
      screen.getByRole("heading", { level: 2, name: "Overview" }),
    ).toBeInTheDocument();
    expect(prose.style.maxWidth).toBe("");
  });

  it.each([
    [480, "480px"],
    ["40rem", "40rem"],
    ["none", "none"],
  ])("sets maxWidth %s as %s", (maxWidth, expected) => {
    render(Prose, { props: { maxWidth } });

    expect(screen.getByTestId("prose").style.maxWidth).toBe(expected);
  });

  it("renders a custom tag", () => {
    render(Prose, { props: { tag: "article" } });

    expect(screen.getByTestId("prose").tagName).toBe("ARTICLE");
  });

  it("reserves each deferred code block the height of its lines", async () => {
    const { rerender } = render(ProseDeferHeights, { props: { lines: 3 } });
    const pre = screen.getByTestId("pre");
    // 3 lines of 20 px at a 16 px font size.
    expect(pre.style.getPropertyValue("--ccs-prose-defer-height")).toBe(
      "3.75em",
    );

    await rerender({ lines: 8 });
    await waitFor(() =>
      expect(pre.style.getPropertyValue("--ccs-prose-defer-height")).toBe(
        "10em",
      ),
    );
  });
});
