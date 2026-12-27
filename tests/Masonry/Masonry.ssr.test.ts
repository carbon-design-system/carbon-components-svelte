// @vitest-environment node
import { renderSSR } from "../utils/ssr";
import Masonry from "./Masonry.test.svelte";

describe("Masonry (server)", () => {
  it("renders the items in source order, not yet placed", () => {
    const { document } = renderSSR(Masonry, { heights: [100, 50, 80] });
    const root = document.querySelector(".bx--masonry");

    expect(root).not.toHaveClass("bx--masonry--placed");
    expect([...(root?.children ?? [])].map((item) => item.textContent)).toEqual(
      ["Item 0", "Item 1", "Item 2"],
    );
    // The script sets each item's column after mount.
    expect(root?.querySelector("[style]")).toBeNull();
  });
});
