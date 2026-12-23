import { render, screen, waitFor } from "@testing-library/svelte";
import { applyTreeEdits } from "carbon-components-svelte/utils/tree-edits.js";
import { findRowById, treeItemById } from "../utils/tree-item-by-id";
import { user } from "../utils/user";
import TreeViewEdit from "./TreeView.edit.test.svelte";

const field = () => screen.findByRole<HTMLInputElement>("textbox");
const noField = () =>
  waitFor(() => expect(screen.queryByRole("textbox")).not.toBeInTheDocument());
const focused = (id: string) =>
  waitFor(() => expect(treeItemById(id)).toHaveFocus());

/** A save that ends when the test says so. */
function deferred() {
  let resolve = () => {};
  let reject = () => {};
  const save = () =>
    new Promise<void>((yes, no) => {
      resolve = yes;
      reject = () => no(new Error("Not saved"));
    });
  return { save, resolve: () => resolve(), reject: () => reject() };
}

describe.each([undefined, true])(
  "TreeView edits (virtualize: %s)",
  (virtualize) => {
    const mount = (props: object = {}) => {
      const onEvent = vi.fn();
      const { component } = render(TreeViewEdit, {
        props: { virtualize, onEvent, ...props },
      });
      return { component, onEvent };
    };

    describe("the name", () => {
      it.each([
        ["file", 10],
        ["branch", 4],
        ["dot", 4],
      ])("selects a name without its ending: %s", async (id, end) => {
        const { component } = mount({
          nodes: [
            { id: "file", text: "config.map.yaml" },
            { id: "branch", text: "v1.2", nodes: [] },
            { id: "dot", text: ".env" },
          ],
        });
        component.editNode(id);
        const input = await field();
        await waitFor(() => expect(input.selectionEnd).toBe(end));
        expect(input.selectionStart).toBe(0);
      });

      it("says why a name can't be used, and keeps the field on Enter", async () => {
        const { component, onEvent } = mount();
        component.editNode("map");
        const input = await field();
        await user.clear(input);
        await user.keyboard("secrets.yaml");
        const alert = await screen.findByRole("alert");
        expect(alert).toHaveTextContent(
          "secrets.yaml is already in Configuration",
        );
        expect(input).toHaveAttribute("aria-invalid", "true");
        expect(input).toHaveAttribute("aria-describedby", alert.id);

        await user.keyboard("{Enter}");
        expect(input).toHaveFocus();
        expect(onEvent).not.toHaveBeenCalled();

        await user.keyboard("2");
        expect(input).not.toHaveAttribute("aria-invalid");
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      });

      it("drops a bad name when the reader leaves, and stays where they went", async () => {
        const { component, onEvent } = mount();
        component.editNode("map");
        await user.clear(await field());
        await user.keyboard("secrets.yaml");
        const after = screen.getByRole("button", { name: "After" });
        await user.click(after);
        await noField();
        expect(onEvent).not.toHaveBeenCalled();
        expect(treeItemById("map")).toHaveTextContent("config-map.yaml");
        expect(after).toHaveFocus();
      });

      it("puts the old name back when the server says no", async () => {
        const server = deferred();
        const { component } = mount({ save: server.save });
        component.editNode("map");
        await user.clear(await field());
        await user.keyboard("other.yaml{Enter}");
        await focused("map");
        expect(treeItemById("map")).toHaveTextContent("other.yaml");
        server.reject();
        await waitFor(() =>
          expect(treeItemById("map")).toHaveTextContent("config-map.yaml"),
        );
        expect(treeItemById("map")).toHaveFocus();
      });
    });

    describe("addNode", () => {
      it("opens a field at the top of the branch, and focuses the new node", async () => {
        const { component, onEvent } = mount({ expandedIds: [] });
        treeItemById("config").focus();
        component.addNode("config");
        const input = await field();
        expect(input).toHaveFocus();
        expect(input).toHaveAccessibleName("New item in Configuration");
        const rows = screen.getAllByRole("treeitem");
        expect(rows.indexOf(input.closest("li") as HTMLElement)).toBe(1);

        await user.keyboard(" role.yaml {Enter}");
        expect(onEvent).toHaveBeenCalledWith("add", {
          parentId: "config",
          node: { text: "role.yaml" },
        });
        await focused("new-role.yaml");
        expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
      });

      it("adds next to a node without a branch, with the fields it gets", async () => {
        const { component, onEvent } = mount();
        component.addNode("map", { badge: 2 });
        await field();
        await user.keyboard("role.yaml{Enter}");
        expect(onEvent).toHaveBeenCalledWith("add", {
          parentId: "config",
          node: { text: "role.yaml", badge: 2 },
        });
      });

      it("adds nothing without a name, and gives the focus back", async () => {
        const { component, onEvent } = mount();
        const button = screen.getByRole("button", { name: "New" });
        const count = screen.getAllByRole("treeitem").length;
        await user.click(button);
        await field();
        await user.keyboard("{Enter}");
        await noField();
        await waitFor(() => expect(button).toHaveFocus());

        component.addNode("map");
        await field();
        await user.keyboard("x{Escape}");
        await focused("map");
        expect(onEvent).not.toHaveBeenCalled();
        expect(screen.getAllByRole("treeitem")).toHaveLength(count);
      });

      it("keeps the field until the server answers", async () => {
        const server = deferred();
        const { component } = mount({ save: server.save });
        component.addNode("config");
        const input = await field();
        await user.keyboard("role.yaml{Enter}");
        await waitFor(() => expect(input).toHaveAttribute("aria-busy", "true"));
        expect(input).toHaveValue("role.yaml");
        server.resolve();
        await focused("new-role.yaml");

        component.addNode("config");
        await field();
        await user.keyboard("other.yaml{Enter}");
        await waitFor(() =>
          expect(screen.getByRole("textbox")).toHaveAttribute("aria-busy"),
        );
        server.reject();
        await noField();
        await focused("config");
      });
    });

    describe("deleteNode", () => {
      it.each([
        ["map", "secrets"],
        ["secrets", "map"],
        ["api", "deploy"],
      ])("moves the focus from %s to %s", async (id, next) => {
        const { component, onEvent } = mount();
        treeItemById(id).focus();
        component.deleteNode(id);
        expect(onEvent).toHaveBeenCalledWith("delete", { id });
        await focused(next);
        expect(findRowById(id)).not.toBeInTheDocument();
      });

      it("leaves the focus where it is outside the tree", async () => {
        const { component } = mount();
        const after = screen.getByRole("button", { name: "After" });
        after.focus();
        await component.deleteNode("map");
        expect(findRowById("map")).not.toBeInTheDocument();
        expect(after).toHaveFocus();
      });

      it("puts a branch back as it was when the server says no", async () => {
        const server = deferred();
        const { component } = mount({ save: server.save });
        treeItemById("config").focus();
        component.deleteNode("config");
        await focused("deploy");
        expect(findRowById("map")).not.toBeInTheDocument();
        server.reject();
        await focused("config");
        expect(treeItemById("map")).toBeInTheDocument();
      });
    });
  },
);

it("changes only the branch that gets the new node", () => {
  const nodes = [{ id: 1, nodes: [{ id: 2 }] }, { id: 3 }];
  const next = applyTreeEdits(nodes, {
    draft: { parentId: 3, node: { id: 4 } },
    texts: new Map(),
    deletedIds: new Set(),
  });
  expect(next[0]).toBe(nodes[0]);
  expect(next[1]).toEqual({ id: 3, nodes: [{ id: 4 }] });
});
