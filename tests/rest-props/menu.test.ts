import { render, screen } from "@testing-library/svelte";
import ContextMenuDivider from "carbon-components-svelte/ContextMenu/ContextMenuDivider.svelte";
import ContextMenuGroup from "carbon-components-svelte/ContextMenu/ContextMenuGroup.svelte";
import ContextMenuRadioGroup from "carbon-components-svelte/ContextMenu/ContextMenuRadioGroup.svelte";
import MenuDivider from "carbon-components-svelte/Menu/MenuDivider.svelte";
import MenuItemGroup from "carbon-components-svelte/Menu/MenuItemGroup.svelte";
import MenuItemRadioGroup from "carbon-components-svelte/Menu/MenuItemRadioGroup.svelte";
import { expectProbe, probe } from "./probe";

describe("menu dividers", () => {
  it.each([
    ["MenuDivider", () => render(MenuDivider, { props: probe })],
    ["ContextMenuDivider", () => render(ContextMenuDivider, { props: probe })],
  ])("%s forwards rest props to the separator", (_, mount) => {
    mount();
    expect(expectProbe("li", "bx--menu-divider")).toHaveAttribute(
      "role",
      "separator",
    );
  });
});

describe("menu groups", () => {
  const props = { ...probe, labelText: "Sort", "aria-describedby": "hint" };
  const labelled = { labelText: "Sort", "aria-label": "Sort by" };

  it.each([
    ["MenuItemGroup", () => render(MenuItemGroup, { props })],
    ["MenuItemRadioGroup", () => render(MenuItemRadioGroup, { props })],
    ["ContextMenuGroup", () => render(ContextMenuGroup, { props })],
    ["ContextMenuRadioGroup", () => render(ContextMenuRadioGroup, { props })],
  ])(
    "%s forwards rest props to the root and naming to the group",
    (_, mount) => {
      mount();
      const root = expectProbe("li");
      const group = screen.getByRole("group");
      expect(root).toHaveAttribute("role", "none");
      expect(root).not.toHaveAttribute("aria-describedby");
      expect(group).toHaveAttribute("aria-describedby", "hint");
      expect(group).toHaveAccessibleName("Sort");
    },
  );

  it.each([
    ["MenuItemGroup", () => render(MenuItemGroup, { props: labelled })],
    ["ContextMenuGroup", () => render(ContextMenuGroup, { props: labelled })],
  ])("%s names the group with a consumer aria-label", (_, mount) => {
    mount();
    expect(screen.getByRole("group")).toHaveAccessibleName("Sort by");
  });
});
