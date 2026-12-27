import { render, screen } from "@testing-library/svelte";
import SlotAliases from "./SlotAliases.test.svelte";

describe("Svelte 5 snippets for renamed slots", () => {
  it.each([
    [
      "Toggletip labelChildren",
      "toggletip-label-children",
      "bx--toggletip-label",
    ],
    ["Modal labelChildren", "modal-label-children", "bx--modal-header__label"],
    ["CardTitle labelChildren", "card-title-label-children", "bx--card__label"],
    [
      "TooltipIcon tooltipChildren",
      "tooltip-icon-tooltip-children",
      "bx--assistive-text",
    ],
    [
      "Tooltip triggerChildren",
      "tooltip-trigger-children",
      "bx--tooltip__label",
    ],
    [
      "ContextMenuOption shortcutChildren",
      "context-menu-shortcut-children",
      "bx--menu-option__info",
    ],
    [
      "MenuItem shortcutChildren",
      "menu-item-shortcut-children",
      "bx--menu-option__info",
    ],
  ])("renders the %s snippet in its slot", (_snippet, testId, className) => {
    render(SlotAliases);

    expect(screen.getByTestId(testId).parentElement).toHaveClass(className);
  });

  it("renders the HeaderNavMenu textChildren snippet in the trigger", () => {
    render(SlotAliases);

    const trigger = screen.getByRole("menuitem", { name: "Products" });
    expect(trigger).toContainElement(
      screen.getByTestId("header-nav-menu-text-children"),
    );
    expect(trigger).not.toHaveTextContent("Ignored");
  });
});
