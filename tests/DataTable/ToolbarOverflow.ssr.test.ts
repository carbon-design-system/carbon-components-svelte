// @vitest-environment node

import { renderSSR } from "../utils/ssr";
import ToolbarOverflow from "./ToolbarOverflow.test.svelte";

describe("Toolbar overflow server render", () => {
  it("renders every control in the row, with no trigger", () => {
    const { document } = renderSSR(ToolbarOverflow, {});
    const items = document.querySelector(".bx--toolbar-content__items");

    expect(
      [...(items?.querySelectorAll("button") ?? [])].map((button) =>
        button.textContent?.trim(),
      ),
    ).toEqual(["Export", "Create balancer"]);
    expect(document.querySelector(".bx--popover")).toBeNull();
    expect(document.querySelector("[aria-controls]")).toBeNull();
    expect(
      document.querySelector('[data-testid="collapsed"]')?.textContent,
    ).toBe("false");
  });
});
