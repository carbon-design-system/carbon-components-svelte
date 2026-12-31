// @vitest-environment node
import { renderSSR } from "../utils/ssr";
import SideNavFilter from "./SideNavFilter.test.svelte";

describe("SideNavFilter SSR", () => {
  it("keeps the nav for a value set on the server, which can't read it", () => {
    const { document } = renderSSR(SideNavFilter, { value: "back" });
    expect(document.querySelector("[hidden]")).toBeNull();
    expect(document.body.textContent).not.toContain("No pages");
  });
});
