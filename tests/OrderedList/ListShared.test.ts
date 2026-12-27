import { render, screen } from "@testing-library/svelte";
import OrderedList from "carbon-components-svelte/OrderedList/OrderedList.svelte";
import UnorderedList from "carbon-components-svelte/UnorderedList/UnorderedList.svelte";
import { user } from "../utils/user";
import List from "./OrderedList.test.svelte";

/** Behavior `OrderedList` and `UnorderedList` share; each row picks the component, root tag and base class. */
const variants = [
  {
    name: "OrderedList",
    component: OrderedList,
    tag: "OL",
    baseClass: "bx--list--ordered",
  },
  {
    name: "UnorderedList",
    component: UnorderedList,
    tag: "UL",
    baseClass: "bx--list--unordered",
  },
] as const;

describe.each(variants)("$name (shared)", ({ component, tag, baseClass }) => {
  it("should render with default props", () => {
    render(List, { props: { component } });

    const list = screen.getByRole("list");
    expect(list).toHaveClass(baseClass);
    expect(list).not.toHaveClass("bx--list--ordered--native");
    expect(list).not.toHaveClass("bx--list--nested");
    expect(list).not.toHaveClass("bx--list--expressive");
  });

  it("should support nested lists", () => {
    render(List, {
      props: {
        component,
        nested: true,
        nestedItems: ["Nested 1", "Nested 2"],
      },
    });

    const lists = screen.getAllByRole("list");
    expect(lists).toHaveLength(4); // Main list + 3 nested lists (one for each main item)

    const mainList = lists[0];
    expect(mainList).toHaveClass(baseClass);
    expect(mainList).toHaveClass("bx--list--nested");

    const nestedLists = lists.slice(1);
    for (const list of nestedLists) {
      expect(list).toHaveClass(baseClass);
      expect(list).toHaveClass("bx--list--nested");
    }

    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(9); // 3 main items + (2 nested items × 3)
  });

  describe("events", () => {
    it("should emit click event", async () => {
      const mock = vi.fn();
      render(List, { props: { component, onclick: mock } });
      const list = screen.getByRole("list");

      await user.click(list);
      expect(mock).toHaveBeenCalled();
    });

    it.each([
      ["mouseover", "onmouseover"],
      ["mouseenter", "onmouseenter"],
      ["mouseleave", "onmouseleave"],
    ])("should emit %s event", (eventName, propName) => {
      const mock = vi.fn();
      render(List, { props: { component, [propName]: mock } });
      const list = screen.getByRole("list");

      const event = new MouseEvent(eventName);
      list.dispatchEvent(event);

      expect(mock).toHaveBeenCalled();
    });
  });

  describe("accessibility", () => {
    it("should have correct ARIA role", () => {
      render(List, { props: { component } });

      const list = screen.getByRole("list");
      expect(list.tagName).toBe(tag);

      const items = screen.getAllByRole("listitem");
      for (const item of items) {
        expect(item.tagName).toBe("LI");
      }
    });

    it("should maintain list structure with nested items", () => {
      render(List, {
        props: {
          component,
          nested: true,
          nestedItems: ["Nested 1", "Nested 2"],
        },
      });

      const lists = screen.getAllByRole("list");
      for (const list of lists) {
        expect(list.tagName).toBe(tag);
        expect(list.children.length).toBeGreaterThan(0);
        for (const child of Array.from(list.children)) {
          expect(child.tagName).toBe("LI");
        }
      }
    });
  });
});
