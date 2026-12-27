import { render, screen } from "@testing-library/svelte";
import SideNavBadge from "./SideNavBadge.test.svelte";

describe("side nav badge slot", () => {
  it.each([
    ["SideNavLink", 0, "link-badge", "link-text"],
    ["SideNavMenu", 1, "submenu-badge", "submenu-title"],
    ["SideNavMenuItem", 2, "link-badge", "link-text"],
  ])("%s renders the badge beside its label", (_, index, badge, label) => {
    render(SideNavBadge);
    const item = screen.getByTestId(`badge-${index}`);
    const wrapper = item.querySelector(`.bx--side-nav__${badge}`);

    expect(wrapper?.tagName).toBe("DIV");
    expect(wrapper?.querySelector(".bx--badge-indicator")).toHaveTextContent(
      "2",
    );
    // The label stays a sibling of the badge so it can truncate.
    expect(item.querySelector(`.bx--side-nav__${label}`)).toHaveTextContent(
      /^Archive$/,
    );
    expect(
      screen
        .getByTestId(`plain-${index}`)
        .querySelector(`.bx--side-nav__${badge}`),
    ).toBeNull();
  });
});
