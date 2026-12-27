import { render, screen } from "@testing-library/svelte";
import { user } from "../utils/user";
import TableContainerWithTable from "./TableContainerWithTable.test.svelte";
import TableSubComponents from "./TableSubComponents.test.svelte";

describe("Table Sub-Components", () => {
  describe("Table", () => {
    it("labels a Table nested in a standalone TableContainer via context", () => {
      render(TableContainerWithTable, {
        props: { title: "Container Title", description: "Container Desc" },
      });

      const table = screen.getByRole("table");

      const labelledbyId = table.getAttribute("aria-labelledby");
      assert(labelledbyId);
      expect(document.getElementById(labelledbyId)).toHaveTextContent(
        "Container Title",
      );

      const describedbyId = table.getAttribute("aria-describedby");
      assert(describedbyId);
      expect(document.getElementById(describedbyId)).toHaveTextContent(
        "Container Desc",
      );
    });

    it("describes a Table by a TableContainer description without a title", () => {
      const { container } = render(TableContainerWithTable, {
        props: { title: "", description: "Container Desc" },
      });

      const table = screen.getByRole("table");
      expect(screen.getByText("Container Desc")).toBeInTheDocument();

      const describedbyId = table.getAttribute("aria-describedby");
      assert(describedbyId);
      expect(document.getElementById(describedbyId)).toHaveTextContent(
        "Container Desc",
      );
      expect(table).not.toHaveAttribute("aria-labelledby");
      expect(
        container.querySelector(".bx--data-table-header__title"),
      ).not.toBeInTheDocument();
    });

    it("omits the description paragraph for a TableContainer title alone", () => {
      const { container } = render(TableContainerWithTable, {
        props: { title: "Container Title", description: "" },
      });

      const table = screen.getByRole("table");
      expect(
        container.querySelector(".bx--data-table-header__description"),
      ).not.toBeInTheDocument();
      expect(table).not.toHaveAttribute("aria-describedby");

      const labelledbyId = table.getAttribute("aria-labelledby");
      assert(labelledbyId);
      expect(document.getElementById(labelledbyId)).toHaveTextContent(
        "Container Title",
      );
    });

    it("renders no TableContainer header without a title or description", () => {
      const { container } = render(TableContainerWithTable, {
        props: { title: "", description: "" },
      });

      expect(
        container.querySelector(".bx--data-table-header"),
      ).not.toBeInTheDocument();
    });

    it("should handle tableStyle prop", () => {
      const { container } = render(TableSubComponents, {
        props: { testComponent: "Table", tableStyle: "width: 100%;" },
      });

      const table = container.querySelector("table");
      expect(table).toHaveAttribute("style", "width: 100%;");
    });
  });

  describe("TableBody", () => {
    it("should render as tbody element", () => {
      const { container } = render(TableSubComponents, {
        props: { testComponent: "TableBody", slotContent: "Body content" },
      });

      const tbody = container.querySelector("tbody");
      expect(tbody).toBeInTheDocument();
      expect(tbody).not.toHaveAttribute("aria-live");
    });

    it("should apply custom attributes", () => {
      const { container } = render(TableSubComponents, {
        props: {
          testComponent: "TableBody",
          "data-testid": "custom-tbody",
        },
      });

      const tbody = container.querySelector("[data-testid='custom-tbody']");
      expect(tbody).toBeInTheDocument();
    });
  });

  it.each([
    ["TableCell", "td"],
    ["TableRow", "tr"],
    ["TableHead", "thead"],
  ] as const)(
    "forwards click and hover events from %s",
    async (testComponent, tag) => {
      const onevent = vi.fn();
      const { container } = render(TableSubComponents, {
        props: { testComponent, onevent },
      });

      const element = container.querySelector(tag);
      assert(element);
      await user.click(element);
      await user.unhover(element);
      for (const name of ["mouseover", "mouseenter", "click", "mouseleave"]) {
        expect(onevent).toHaveBeenCalledWith(name);
      }
    },
  );

  describe("TableFoot", () => {
    it("should render as tfoot element", () => {
      const { container } = render(TableSubComponents, {
        props: { testComponent: "TableFoot", slotContent: "Foot content" },
      });

      const tfoot = container.querySelector("tfoot");
      expect(tfoot).toBeInTheDocument();
      expect(screen.getByText("Foot content")).toBeInTheDocument();
    });

    it("should apply custom attributes", () => {
      const { container } = render(TableSubComponents, {
        props: {
          testComponent: "TableFoot",
          "data-testid": "custom-tfoot",
        },
      });

      const tfoot = container.querySelector(
        "tfoot[data-testid='custom-tfoot']",
      );
      expect(tfoot).toBeInTheDocument();
    });
  });
});
