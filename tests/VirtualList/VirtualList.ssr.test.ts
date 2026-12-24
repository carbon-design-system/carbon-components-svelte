// @vitest-environment node
import VirtualList from "carbon-components-svelte/VirtualList/VirtualList.svelte";
import { renderSSR } from "../utils/ssr";

describe("VirtualList scroll region", () => {
  it("renders a labelled, focusable region on the server", () => {
    const { document } = renderSSR(VirtualList, { labelText: "Events" });
    const root = document.querySelector(".bx--virtual-list");
    expect(root).toHaveAttribute("role", "region");
    expect(root).toHaveAttribute("aria-label", "Events");
    expect(root).toHaveAttribute("tabindex", "0");
  });

  it("keeps an unlabelled list free of an additional tab stop", () => {
    const { document } = renderSSR(VirtualList);
    const root = document.querySelector(".bx--virtual-list");
    expect(root).not.toHaveAttribute("role");
    expect(root).not.toHaveAttribute("tabindex");
  });

  it("preserves an explicitly provided label, role, and tab index", () => {
    const { document } = renderSSR(VirtualList, {
      labelText: "List",
      "aria-label": "Consumer label",
      role: "group",
      tabindex: -1,
    });
    const root = document.querySelector(".bx--virtual-list");
    expect(root).toHaveAttribute("aria-label", "Consumer label");
    expect(root).toHaveAttribute("role", "group");
    expect(root).toHaveAttribute("tabindex", "-1");
  });
});
