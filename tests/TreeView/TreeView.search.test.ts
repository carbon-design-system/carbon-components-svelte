import { render, screen, waitFor } from "@testing-library/svelte";
import { tick } from "svelte";
import { treeItemById } from "../utils/tree-item-by-id";
import { user } from "../utils/user";
import TreeViewSearch from "./TreeView.search.test.svelte";
import TreeViewSearchSlot from "./TreeView.searchSlot.test.svelte";

const text = (testId: string) => screen.getByTestId(testId).textContent;
const input = () => screen.getByRole("textbox", { name: "Search" });
const marks = () =>
  [...document.querySelectorAll("mark")].map((mark) => mark.textContent);

describe.each([undefined, true])(
  "TreeView search (virtualize: %s)",
  (virtualize) => {
    const mount = (props: object = {}) =>
      render(TreeViewSearch, { props: { virtualize, ...props } });

    it("marks the matches and opens only the way to the current one", async () => {
      const { component } = mount();
      await user.type(input(), "gate");

      expect(text("matches")).toBe(
        "accounts-gateway gateway stage-gateway ledger-gateway",
      );
      expect(text("current")).toBe("accounts-gateway");
      expect(text("open")).toBe("accounts");
      expect(marks()).toEqual(["gate", "gate"]);
      expect(input()).toHaveFocus();

      component.next();
      await tick();
      expect(text("current")).toBe("gateway");
      expect(text("open")).toBe("");
      component.next();
      await tick();
      expect(text("open")).toBe("gateway stage");
      expect(marks()).toContain("GATE");

      await user.clear(input());
      expect(text("open")).toBe("");
      expect(text("current")).toBe("none");
      expect(marks()).toEqual([]);
    });

    it("starts at the active node, and goes around at both ends", async () => {
      const { component } = mount({ activeId: "gateway" });
      await user.type(input(), "gate");
      expect(text("current")).toBe("gateway");
      component.previous();
      component.previous();
      await tick();
      expect(text("current")).toBe("ledger-gateway");
      component.next();
      await tick();
      expect(text("current")).toBe("accounts-gateway");
    });

    it("counts the matches inside a closed branch", async () => {
      mount({ expandedIds: ["accounts"] });
      await user.type(input(), "gate");
      expect(treeItemById("gateway")).toHaveTextContent(/, 1 match inside/);
      expect(treeItemById("accounts")).not.toHaveTextContent("inside");
      await user.type(input(), "way.yaml");
      expect(treeItemById("ledger")).toHaveTextContent(/, 1 match inside/);
      expect(treeItemById("gateway")).toHaveTextContent(/, 1 match inside/);
    });

    it("keeps the branches of a picked match open", async () => {
      const { component } = mount();
      await user.type(input(), "gate");
      await user.click(treeItemById("accounts-gateway"));
      component.next();
      await tick();
      await user.clear(input());
      expect(text("open")).toBe("accounts");
    });

    it("keeps a branch the reader closed or opened", async () => {
      mount({ expandedIds: ["ledger"] });
      await user.type(input(), "gate");
      expect(text("open")).toBe("ledger accounts");
      treeItemById("ledger").focus();
      await user.keyboard("{ArrowLeft}");
      treeItemById("gateway").focus();
      await user.keyboard("{ArrowRight}");
      await user.clear(input());
      expect(text("open")).toBe("gateway");
    });

    it("goes to the next match with F3 in the tree, and takes the focus", async () => {
      mount();
      await user.type(input(), "gate");
      treeItemById("accounts-gateway").focus();
      await user.keyboard("{F3}");
      await waitFor(() => expect(treeItemById("gateway")).toHaveFocus());
      expect(text("open")).toBe("");
      await user.keyboard("{Shift>}{F3}{/Shift}");
      await waitFor(() =>
        expect(treeItemById("accounts-gateway")).toHaveFocus(),
      );
      await user.keyboard("{Meta>}g{/Meta}");
      await waitFor(() => expect(treeItemById("gateway")).toHaveFocus());
    });

    it("doesn't close the branch with the focus in it", async () => {
      const { component } = mount();
      await user.type(input(), "gate");
      treeItemById("accounts-gateway").focus();
      component.next();
      await tick();
      expect(text("open")).toBe("accounts");
      expect(treeItemById("accounts-gateway")).toHaveFocus();
    });

    it("searches only a branch that is on its own", async () => {
      mount({ searchText: "gate", rootId: "stage" });
      await tick();
      expect(text("matches")).toBe("stage-gateway");
      expect(text("open")).toBe("stage");
      expect(treeItemById("stage-gateway")).toBeInTheDocument();
    });

    it("starts at the match it is given", async () => {
      mount({ searchText: "gate", currentMatchId: "stage-gateway" });
      await tick();
      expect(text("current")).toBe("stage-gateway");
      expect(text("open")).toBe("gateway stage");
      expect(marks()).toContain("GATE");
    });
  },
);

it("gives the slot each node's match", async () => {
  const { rerender } = render(TreeViewSearchSlot);
  expect(screen.getByTestId("1")).toHaveTextContent("idle");
  await rerender({ searchText: "gate" });
  expect(screen.getByTestId("1")).toHaveTextContent(
    JSON.stringify({ range: [0, 4], inside: 1, current: true }),
  );
  expect(screen.getByTestId("3")).toHaveTextContent(
    JSON.stringify({ range: null, inside: 0, current: false }),
  );
});

it("finds a name without its accents or its case", async () => {
  render(TreeViewSearch, { props: { searchText: "sao" } });
  await tick();
  expect(marks()).toEqual(["São"]);
});
