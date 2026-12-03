import { render, screen } from "@testing-library/svelte";
import type ToolbarBatchActionsComponent from "carbon-components-svelte/DataTable/ToolbarBatchActions.svelte";
import { type ComponentProps, tick } from "svelte";
import { shellImmersive } from "../../src/UIShell/nav-store.js";
import { expectInlineStyle } from "../utils/inline-style";
import DataTableToolbarNoBatch from "./DataTableToolbarNoBatch.test.svelte";
import Toolbar from "./Toolbar.test.svelte";

describe("DataTable Toolbar", () => {
  describe("Toolbar", () => {
    it("should render with default props", () => {
      const { container } = render(Toolbar, {
        props: { testComponent: "Toolbar", slotContent: "Toolbar content" },
      });

      const toolbar = container.querySelector(".bx--table-toolbar");
      expect(toolbar).toBeInTheDocument();
      expect(toolbar?.tagName).toBe("SECTION");
      expect(toolbar).not.toHaveAttribute("aria-label");
    });

    it("sets ariaLabel outside a DataTable", () => {
      const { container } = render(Toolbar, {
        props: { testComponent: "Toolbar", ariaLabel: "Text formatting" },
      });

      expect(container.querySelector(".bx--table-toolbar")).toHaveAttribute(
        "aria-label",
        "Text formatting",
      );
    });

    it("defaults ariaLabel to data table toolbar inside a DataTable", () => {
      const { container } = render(DataTableToolbarNoBatch);

      expect(container.querySelector(".bx--table-toolbar")).toHaveAttribute(
        "aria-label",
        "data table toolbar",
      );
    });

    it("should handle default size", () => {
      const { container } = render(Toolbar, {
        props: { testComponent: "Toolbar", size: "default" },
      });

      const toolbar = container.querySelector(".bx--table-toolbar");
      expect(toolbar).toHaveClass("bx--table-toolbar--normal");
      expect(toolbar).not.toHaveClass("bx--table-toolbar--small");
    });

    it("should handle small size", () => {
      const { container } = render(Toolbar, {
        props: { testComponent: "Toolbar", size: "sm" },
      });

      const toolbar = container.querySelector(".bx--table-toolbar");
      expect(toolbar).toHaveClass("bx--table-toolbar--small");
      expect(toolbar).not.toHaveClass("bx--table-toolbar--normal");
    });

    it("should handle xs size", () => {
      const { container } = render(Toolbar, {
        props: { testComponent: "Toolbar", size: "xs" },
      });

      const toolbar = container.querySelector(".bx--table-toolbar");
      expect(toolbar).toHaveClass("bx--table-toolbar--xs");
      expect(toolbar).not.toHaveClass("bx--table-toolbar--small");
      expect(toolbar).not.toHaveClass("bx--table-toolbar--normal");
    });

    it("should have z-index style", () => {
      const { container } = render(Toolbar, {
        props: { testComponent: "Toolbar" },
      });

      const toolbar = container.querySelector(".bx--table-toolbar");
      expect(toolbar).toHaveStyle("z-index: 1");
    });

    it("should render slot content", () => {
      render(Toolbar, {
        props: {
          testComponent: "Toolbar",
          slotContent: "Custom toolbar content",
        },
      });

      expect(screen.getByText("Custom toolbar content")).toBeInTheDocument();
    });

    it("should support a custom aria-label", () => {
      const { container } = render(Toolbar, {
        props: { testComponent: "Toolbar", ariaLabel: "Users table toolbar" },
      });

      const toolbar = container.querySelector(".bx--table-toolbar");
      expect(toolbar).toHaveAttribute("aria-label", "Users table toolbar");
    });

    it("should apply custom attributes", () => {
      const { container } = render(Toolbar, {
        props: {
          testComponent: "Toolbar",
          "data-testid": "custom-toolbar",
        },
      });

      const toolbar = container.querySelector("[data-testid='custom-toolbar']");
      expect(toolbar).toBeInTheDocument();
    });

    it("should not have the sticky class by default", () => {
      const { container } = render(Toolbar, {
        props: { testComponent: "Toolbar" },
      });

      const toolbar = container.querySelector(".bx--table-toolbar");
      expect(toolbar).not.toHaveClass("bx--table-toolbar--sticky");
      expectInlineStyle(toolbar, { top: "" });
    });

    it("should have the sticky class when sticky is set", () => {
      const { container } = render(Toolbar, {
        props: { testComponent: "Toolbar", sticky: true },
      });

      const toolbar = container.querySelector(".bx--table-toolbar");
      expect(toolbar).toHaveClass("bx--table-toolbar--sticky");
    });

    it("should convert a numeric stickyOffset to pixels", () => {
      const { container } = render(Toolbar, {
        props: { testComponent: "Toolbar", sticky: true, stickyOffset: 48 },
      });

      const toolbar = container.querySelector(".bx--table-toolbar");
      expect(toolbar).toHaveStyle("top: 48px");
    });

    it("should use a string stickyOffset as-is", () => {
      const { container } = render(Toolbar, {
        props: {
          testComponent: "Toolbar",
          sticky: true,
          stickyOffset: "3rem",
        },
      });

      const toolbar = container.querySelector(".bx--table-toolbar");
      // jsdom's getComputedStyle resolves `rem` to `px`, so `toHaveStyle`
      // can't assert this; check the inline style directly instead.
      expectInlineStyle(toolbar, { top: "3rem" });
    });

    it('stacks below the Header for stickyOffset="stack"', async () => {
      const { container } = render(Toolbar, {
        props: {
          testComponent: "Toolbar",
          sticky: true,
          stickyOffset: "stack",
          withHeader: true,
        },
      });

      const toolbar = container.querySelector(".bx--table-toolbar");
      await vi.waitFor(() => expectInlineStyle(toolbar, { top: "48px" }));
    });

    it("should default stickyOffset to 0 without a Header on the page", () => {
      const { container } = render(Toolbar, {
        props: { testComponent: "Toolbar", sticky: true },
      });

      const toolbar = container.querySelector(".bx--table-toolbar");
      expectInlineStyle(toolbar, { top: "0px" });
    });

    it("should default stickyOffset to the UI Shell header height when a Header is rendered", () => {
      const { container } = render(Toolbar, {
        props: { testComponent: "Toolbar", sticky: true, withHeader: true },
      });

      const toolbar = container.querySelector(".bx--table-toolbar");
      expectInlineStyle(toolbar, { top: "48px" });
    });

    it("should default stickyOffset to 0 while focus mode hides the Header", async () => {
      const { container } = render(Toolbar, {
        props: { testComponent: "Toolbar", sticky: true, withHeader: true },
      });
      const toolbar = container.querySelector(".bx--table-toolbar");

      shellImmersive.set(true);
      await tick();
      expectInlineStyle(toolbar, { top: "0px" });
      shellImmersive.set(false);
      await tick();
      expectInlineStyle(toolbar, { top: "48px" });
    });

    it("should let an explicit stickyOffset override the Header default", () => {
      const { container } = render(Toolbar, {
        props: {
          testComponent: "Toolbar",
          sticky: true,
          withHeader: true,
          stickyOffset: 0,
        },
      });

      const toolbar = container.querySelector(".bx--table-toolbar");
      expectInlineStyle(toolbar, { top: "0px" });
    });
  });

  describe("ToolbarContent", () => {
    it("should render with default props", () => {
      const { container } = render(Toolbar, {
        props: { testComponent: "ToolbarContent", slotContent: "Content" },
      });

      const content = container.querySelector(".bx--toolbar-content");
      expect(content).toBeInTheDocument();
      expect(content?.tagName).toBe("DIV");
    });

    it("should render slot content", () => {
      render(Toolbar, {
        props: {
          testComponent: "ToolbarContent",
          slotContent: "Toolbar content text",
        },
      });

      expect(screen.getByText("Toolbar content text")).toBeInTheDocument();
    });
  });

  describe("ToolbarBatchActions", () => {
    it("should render in standalone mode with selectedIds", () => {
      const { container } = render(Toolbar, {
        props: {
          testComponent: "ToolbarBatchActions",
          selectedIds: [1, 2, 3],
        },
      });

      const batchActions = container.querySelector(".bx--batch-actions");
      expect(batchActions).toBeInTheDocument();
      expect(batchActions).toHaveClass("bx--batch-actions--active");
    });

    it("should display correct count of selected items", () => {
      render(Toolbar, {
        props: {
          testComponent: "ToolbarBatchActions",
          selectedIds: [1, 2, 3],
        },
      });

      expect(screen.getByText("3 items selected")).toBeInTheDocument();
    });

    it("should display singular form for one item", () => {
      render(Toolbar, {
        props: {
          testComponent: "ToolbarBatchActions",
          selectedIds: [1],
        },
      });

      expect(screen.getByText("1 item selected")).toBeInTheDocument();
    });

    it("should not be active when selectedIds is empty", () => {
      const { container } = render(Toolbar, {
        props: {
          testComponent: "ToolbarBatchActions",
          selectedIds: [],
        },
      });

      const batchActions = container.querySelector(".bx--batch-actions");
      expect(batchActions).not.toHaveClass("bx--batch-actions--active");
    });

    it("should be active when active prop is true", () => {
      const { container } = render(Toolbar, {
        props: {
          testComponent: "ToolbarBatchActions",
          selectedIds: [],
          active: true,
        },
      });

      const batchActions = container.querySelector(".bx--batch-actions");
      expect(batchActions).toHaveClass("bx--batch-actions--active");
    });

    it("should render the selected count with a custom formatTotalSelected", () => {
      render(Toolbar, {
        props: {
          testComponent: "ToolbarBatchActions",
          selectedIds: [1, 2, 3],
          formatTotalSelected: (count: number) => `${count} chosen`,
        },
      });

      expect(screen.getByText("3 chosen")).toBeInTheDocument();
    });

    it("should render the cancel slot in place of the default text", () => {
      render(Toolbar, {
        props: {
          testComponent: "ToolbarBatchActionsCancelSlot",
          selectedIds: [1, 2],
          slotContent: "Custom cancel",
        },
      });

      expect(screen.getByText("Custom cancel")).toBeInTheDocument();
      expect(screen.queryByText("Cancel")).not.toBeInTheDocument();
    });

    it("should dispatch cancel event when cancel button is clicked", () => {
      let cancelFired = false;
      render(Toolbar, {
        props: {
          testComponent: "ToolbarBatchActions",
          selectedIds: [1, 2],
          oncancel: () => {
            cancelFired = true;
          },
        },
      });

      const cancelButton = screen.getByText("Cancel");

      cancelButton.click();
      expect(cancelFired).toBe(true);
    });

    describe("Generics", () => {
      it("should support custom Id types with generics", () => {
        type CustomId = "row-1" | "row-2" | "row-3";

        type ComponentType = ToolbarBatchActionsComponent<CustomId>;
        type Props = ComponentProps<ComponentType>;

        expectTypeOf<Props["selectedIds"]>().toEqualTypeOf<
          ReadonlyArray<CustomId> | undefined
        >();
      });

      it("should work with number Id types", () => {
        type ComponentType = ToolbarBatchActionsComponent<number>;
        type Props = ComponentProps<ComponentType>;

        expectTypeOf<Props["selectedIds"]>().toEqualTypeOf<
          ReadonlyArray<number> | undefined
        >();
      });

      it("should default to any type when generic is not specified", () => {
        type ComponentType = ToolbarBatchActionsComponent;
        type Props = ComponentProps<ComponentType>;

        expectTypeOf<Props["selectedIds"]>().toEqualTypeOf<
          // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Testing default any type
          ReadonlyArray<any> | undefined
        >();
      });
    });
  });
});
