import { render, screen } from "@testing-library/svelte";
import HeaderPanelDivider from "carbon-components-svelte/UIShell/HeaderPanelDivider.svelte";
import HeaderPanelGroup from "carbon-components-svelte/UIShell/HeaderPanelGroup.svelte";
import ProfileMenuDetail from "carbon-components-svelte/UIShell/ProfileMenuDetail.svelte";
import ProfileMenuDivider from "carbon-components-svelte/UIShell/ProfileMenuDivider.svelte";
import SideNavItems from "carbon-components-svelte/UIShell/SideNavItems.svelte";
import { expectProbe, probe } from "./probe";

describe("UI shell rest props", () => {
  it("HeaderPanelDivider forwards rest props to the rule's li", () => {
    render(HeaderPanelDivider, { props: probe });
    expect(expectProbe("li").querySelector("hr")).toHaveClass(
      "bx--switcher__item--divider",
    );
  });

  it("ProfileMenuDetail forwards rest props to the root", () => {
    render(ProfileMenuDetail, { props: { ...probe, label: "Plan" } });
    expectProbe("div", "bx--profile-menu__detail");
  });

  it("ProfileMenuDivider forwards rest props to the rule", () => {
    render(ProfileMenuDivider, { props: probe });
    expectProbe("hr", "bx--profile-menu__divider");
  });

  it("SideNavItems forwards rest props to the list", () => {
    render(SideNavItems, { props: probe });
    expectProbe("ul", "bx--side-nav__items");
  });

  it("HeaderPanelGroup forwards rest props to the root and naming to the list", () => {
    render(HeaderPanelGroup, {
      props: { ...probe, label: "Apps", "aria-describedby": "hint" },
    });
    const root = expectProbe("li", "bx--header-panel-group");
    expect(root).not.toHaveAttribute("aria-describedby");
    expect(screen.getByRole("list")).toHaveAttribute(
      "aria-describedby",
      "hint",
    );
    expect(screen.getByRole("list")).toHaveAccessibleName("Apps");
  });

  it("HeaderPanelGroup names the list with a consumer aria-label", () => {
    render(HeaderPanelGroup, {
      props: { label: "Apps", "aria-label": "Your apps" },
    });
    const list = screen.getByRole("list");
    expect(list).toHaveAccessibleName("Your apps");
    expect(list).not.toHaveAttribute("aria-labelledby");
  });
});
