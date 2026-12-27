import { render, screen } from "@testing-library/svelte";
import { user } from "../utils/user";
import ToolbarMenuTest from "./ToolbarMenu.test.svelte";

describe("DataTable Toolbar Menu", () => {
  describe("ToolbarMenu", () => {
    it("should be flipped when open", () => {
      const { container } = render(ToolbarMenuTest, {
        props: { testComponent: "ToolbarMenu", menuProps: { open: true } },
      });

      const menuOptions = container.querySelector(".bx--overflow-menu-options");
      expect(menuOptions).toHaveClass("bx--overflow-menu--flip");
    });

    it("should apply custom class", () => {
      const { container } = render(ToolbarMenuTest, {
        props: {
          testComponent: "ToolbarMenu",
          class: "custom-menu-class",
        },
      });

      const menu = container.querySelector(".bx--overflow-menu");
      expect(menu).toHaveClass("custom-menu-class");
    });

    it("should render slot content when open", () => {
      render(ToolbarMenuTest, {
        props: {
          testComponent: "ToolbarMenu",
          menuProps: { open: true },
          slotContent: "Menu items here",
        },
      });

      expect(screen.getByText("Menu items here")).toBeInTheDocument();
    });
  });

  describe("ToolbarMenuItem", () => {
    async function renderOpen(props: Record<string, unknown> = {}) {
      const onevent = vi.fn();
      const { container } = render(ToolbarMenuTest, {
        props: {
          testComponent: "ToolbarMenuItem",
          slotContent: "Item",
          onevent,
          ...props,
        },
      });
      const button = container.querySelector(".bx--overflow-menu");
      assert(button);
      await user.click(button);
      return { container, onevent };
    }

    it("should handle click events", async () => {
      const { onevent } = await renderOpen();

      await user.click(screen.getByText("Item"));

      expect(onevent).toHaveBeenCalledWith("click");
    });

    it("should handle keydown events", async () => {
      const { container, onevent } = await renderOpen();

      const menuItem = container.querySelector(
        ".bx--overflow-menu-options__option",
      );
      assert(menuItem instanceof HTMLElement);
      menuItem.focus();
      await user.keyboard("{Enter}");

      expect(onevent).toHaveBeenCalledWith("keydown");
    });

    it("should apply custom attributes", async () => {
      await renderOpen({ "data-testid": "custom-menu-item" });

      expect(screen.getByTestId("custom-menu-item")).toBeInTheDocument();
    });
  });
});

describe("ToolbarMenu overflow cleanup", () => {
  it("resets parent Toolbar overflow when the menu unmounts while open", async () => {
    const { container, rerender } = render(ToolbarMenuTest, {
      props: { testComponent: "ToolbarMenu", slotContent: "Item" },
    });

    const toolbar = container.querySelector<HTMLElement>(".bx--table-toolbar");
    const trigger = container.querySelector(".bx--overflow-menu");
    assert(toolbar);
    assert(trigger);

    await user.click(trigger);
    expect(toolbar.style.overflow).toBe("visible");

    await rerender({ showMenu: false });

    expect(toolbar.style.overflow).toBe("");
  });
});
