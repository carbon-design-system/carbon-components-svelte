import { render, screen } from "@testing-library/svelte";
import TooltipFooter from "carbon-components-svelte/Tooltip/TooltipFooter.svelte";
import SearchMenuGroup from "../aria-forwarding/fixtures/SearchMenuGroup.test.svelte";
import ToolbarContent from "./ToolbarContent.test.svelte";
import { expectProbe, probe } from "./probe";

describe("toolbar, tooltip and search menu rest props", () => {
  it("ToolbarContent forwards rest props to the root", () => {
    render(ToolbarContent, { props: probe });
    const root = expectProbe("div", "bx--toolbar-content");
    expect(root).toContainElement(
      screen.getByRole("button", { name: "Create" }),
    );
  });

  it("TooltipFooter forwards rest props to the root", () => {
    render(TooltipFooter, { props: probe });
    expectProbe("div", "bx--tooltip__footer");
  });

  it("SearchMenuGroup forwards rest props to the group", () => {
    render(SearchMenuGroup, {
      props: { ...probe, "aria-label": "Recent searches" },
    });
    const group = expectProbe("div", "bx--search-menu-group");
    expect(group).toHaveAttribute("role", "group");
    expect(group).toHaveAccessibleName("Recent searches");
  });
});
