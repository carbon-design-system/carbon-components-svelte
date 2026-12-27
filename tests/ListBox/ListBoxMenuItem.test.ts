import { render, screen } from "@testing-library/svelte";
import { user } from "../utils/user";
import ListBoxMenuItem from "./ListBoxMenuItem.test.svelte";

describe("ListBoxMenuItem", () => {
  it("should render with default props", () => {
    render(ListBoxMenuItem, { props: { slotContent: "Menu item" } });

    const menuItem = screen.getByRole("option");
    expect(menuItem).toHaveClass("bx--list-box__menu-item");
  });

  it("should handle active state", () => {
    render(ListBoxMenuItem, {
      props: {
        active: true,
        slotContent: "Active item",
      },
    });

    const menuItem = screen.getByRole("option");
    expect(menuItem).toHaveClass("bx--list-box__menu-item--active");
    expect(menuItem).not.toHaveClass("bx--list-box__menu-item--highlighted");
    expect(menuItem).toHaveAttribute("aria-selected", "true");
  });

  it("should handle inactive state", () => {
    render(ListBoxMenuItem, {
      props: {
        active: false,
        slotContent: "Inactive item",
      },
    });

    const menuItem = screen.getByRole("option");
    expect(menuItem).not.toHaveClass("bx--list-box__menu-item--active");
    expect(menuItem).toHaveAttribute("aria-selected", "false");
  });

  it("should handle disabled state", () => {
    render(ListBoxMenuItem, {
      props: {
        disabled: true,
        slotContent: "Disabled item",
      },
    });

    const menuItem = screen.getByRole("option");
    expect(menuItem).toHaveAttribute("aria-disabled", "true");
    expect(menuItem).toHaveAttribute("disabled", "true");
  });

  it("should handle enabled state", () => {
    render(ListBoxMenuItem, {
      props: {
        disabled: false,
        slotContent: "Enabled item",
      },
    });

    const menuItem = screen.getByRole("option");
    expect(menuItem).not.toHaveAttribute("aria-disabled");
    expect(menuItem).not.toHaveAttribute("disabled");
  });

  it("should handle click events", async () => {
    const clickHandler = vi.fn();
    render(ListBoxMenuItem, {
      props: { slotContent: "Clickable item", onclick: clickHandler },
    });

    const menuItem = screen.getByRole("option");
    await user.click(menuItem);

    expect(clickHandler).toHaveBeenCalled();
  });

  it("still fires click on a disabled item, which the parent handles", async () => {
    const clickHandler = vi.fn();
    render(ListBoxMenuItem, {
      props: {
        disabled: true,
        slotContent: "Disabled clickable",
        onclick: clickHandler,
      },
    });

    const menuItem = screen.getByRole("option");
    await user.click(menuItem);

    expect(clickHandler).toHaveBeenCalled();
  });

  it("should handle mouseenter events", async () => {
    const mouseenterHandler = vi.fn();
    render(ListBoxMenuItem, {
      props: { slotContent: "Hover item", onmouseenter: mouseenterHandler },
    });

    const menuItem = screen.getByRole("option");
    await user.hover(menuItem);

    expect(mouseenterHandler).toHaveBeenCalled();
  });

  it("should handle mouseleave events", async () => {
    const mouseleaveHandler = vi.fn();
    render(ListBoxMenuItem, {
      props: { slotContent: "Unhover item", onmouseleave: mouseleaveHandler },
    });

    const menuItem = screen.getByRole("option");
    await user.hover(menuItem);
    await user.unhover(menuItem);

    expect(mouseleaveHandler).toHaveBeenCalled();
  });

  it("should render slot content inside option wrapper", () => {
    render(ListBoxMenuItem, { props: { slotContent: "Wrapped content" } });

    const option = screen
      .getByText("Wrapped content")
      .closest(".bx--list-box__menu-item__option");
    expect(option).toBeInTheDocument();
  });

  it("pads the option for a left icon when hasLeftIcon is set", () => {
    render(ListBoxMenuItem, {
      props: { slotContent: "Icon item", hasLeftIcon: true },
    });

    const option = screen
      .getByText("Icon item")
      .closest(".bx--list-box__menu-item__option");
    expect(option).toHaveClass("bx--list-box__menu-item__option--icon-left");
  });

  it("should have tabindex -1", () => {
    render(ListBoxMenuItem, { props: { slotContent: "Tabindex item" } });

    const menuItem = screen.getByRole("option");
    expect(menuItem).toHaveAttribute("tabindex", "-1");
  });
});
