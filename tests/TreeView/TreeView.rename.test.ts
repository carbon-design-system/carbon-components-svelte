import { render, screen, waitFor } from "@testing-library/svelte";
import TreeView from "carbon-components-svelte/TreeView/TreeView.svelte";
import { flushMacrotask } from "../utils/flush-macrotask";
import { treeItemById } from "../utils/tree-item-by-id";
import { user } from "../utils/user";
import TreeViewRename from "./TreeView.rename.test.svelte";

/** The element carrying the double-click-to-rename handler for a row. */
function labelOf(id: string): HTMLElement {
  const row = treeItemById(id);
  const el =
    row.querySelector(".bx--tree-node__label__text") ??
    row.querySelector(".bx--tree-node__label");
  assert(el instanceof HTMLElement);
  return el;
}

async function findRenameInput(): Promise<HTMLInputElement> {
  const input = await screen.findByRole("textbox");
  assert(input instanceof HTMLInputElement);
  return input;
}

async function startRename(id: string): Promise<HTMLInputElement> {
  treeItemById(id).focus();
  await user.keyboard("{F2}");
  return findRenameInput();
}

describe("TreeView inline rename", () => {
  it("swaps in an input with the node text selected on F2", async () => {
    render(TreeViewRename);

    const input = await startRename("leaf");
    expect(input).toHaveValue("Leaf");
    expect(input).toHaveFocus();
    expect(input.selectionStart).toBe(0);
    expect(input.selectionEnd).toBe("Leaf".length);
  });

  it("swaps in an input with the node text selected on double-click", async () => {
    render(TreeViewRename);

    await user.dblClick(labelOf("root"));

    const input = await findRenameInput();
    expect(input).toHaveValue("Root");
    expect(input).toHaveFocus();
    expect(input.selectionStart).toBe(0);
    expect(input.selectionEnd).toBe("Root".length);
  });

  it("names the input with a translated text", async () => {
    render(TreeView, {
      nodes: [{ id: "leaf", text: "Leaf" }],
      editable: true,
      labelText: "Dateien",
      translateWithId: (id, { name }) =>
        id === "renameNode" ? `${name} umbenennen` : id,
    });

    expect(await startRename("leaf")).toHaveAccessibleName(
      "Dateien umbenennen",
    );
  });

  it("commits on Enter and reports the change", async () => {
    const onRename = vi.fn();
    render(TreeViewRename, { onRename });

    await startRename("leaf");
    await user.keyboard("Renamed{Enter}");

    expect(onRename).toHaveBeenCalledWith({
      id: "leaf",
      text: "Renamed",
      previousText: "Leaf",
    });
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("commits on blur", async () => {
    const onRename = vi.fn();
    render(TreeViewRename, { onRename });

    await startRename("leaf");
    await user.keyboard("Renamed");
    await user.click(document.body);

    expect(onRename).toHaveBeenCalledWith({
      id: "leaf",
      text: "Renamed",
      previousText: "Leaf",
    });
  });

  it("cancels on Escape and returns focus to the row", async () => {
    const onRename = vi.fn();
    render(TreeViewRename, { onRename });

    const leaf = treeItemById("leaf");
    await startRename("leaf");
    await user.keyboard("Renamed{Escape}");

    await waitFor(() => expect(leaf).toHaveFocus());
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(leaf).toHaveTextContent("Leaf");
    expect(onRename).not.toHaveBeenCalled();
  });

  it.each([
    ["unchanged", "{Enter}"],
    ["whitespace-only", "   {Enter}"],
  ])("reports nothing when the committed text is %s", async (_, keys) => {
    const onRename = vi.fn();
    render(TreeViewRename, { onRename });

    await startRename("leaf");
    await user.keyboard(keys);

    expect(onRename).not.toHaveBeenCalled();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("types a space without triggering type-ahead or selection", async () => {
    render(TreeViewRename);

    const leaf = treeItemById("leaf");
    const input = await startRename("leaf");
    await user.keyboard(" x");

    expect(input).toHaveFocus();
    expect(input).toHaveValue(" x");
    expect(leaf).toHaveAttribute("aria-selected", "false");
  });

  it("never edits disabled or link nodes", async () => {
    const { component } = render(TreeViewRename);

    await user.dblClick(labelOf("blocked"));
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();

    await user.dblClick(labelOf("link"));
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();

    for (const id of ["blocked", "link"]) {
      component.edit(id);
      // eslint-disable-next-line no-await-in-loop -- the next edit would close this one
      await flushMacrotask();
      expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    }
  });

  it("opts a node out with node.editable set to false", async () => {
    const { component } = render(TreeViewRename);

    treeItemById("root").focus();
    await user.keyboard("{ArrowRight}");
    await user.dblClick(labelOf("locked"));
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();

    component.edit("locked");
    await flushMacrotask();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("expands ancestors when editNode targets a collapsed node", async () => {
    const { component } = render(TreeViewRename);

    const root = treeItemById("root");
    expect(root).toHaveAttribute("aria-expanded", "false");

    component.edit("child");

    const input = await findRenameInput();
    expect(root).toHaveAttribute("aria-expanded", "true");
    expect(input).toHaveValue("Child");
    expect(input).toHaveFocus();
  });

  it("renames virtualized rows", async () => {
    const onRename = vi.fn();
    render(TreeViewRename, {
      onRename,
      virtualize: true,
      nodes: [
        { id: "a", text: "Alpha" },
        { id: "b", text: "Beta" },
      ],
    });

    const input = await startRename("b");
    expect(input).toHaveValue("Beta");
    await user.keyboard("Gamma{Enter}");

    expect(onRename).toHaveBeenCalledWith({
      id: "b",
      text: "Gamma",
      previousText: "Beta",
    });
    await waitFor(() => expect(treeItemById("b")).toHaveFocus());
  });
});
