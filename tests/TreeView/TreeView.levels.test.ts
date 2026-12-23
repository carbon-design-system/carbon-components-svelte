import { render, screen, waitFor } from "@testing-library/svelte";
import type { TreeNode } from "carbon-components-svelte/TreeView/TreeView.svelte";
import { flushMacrotask } from "../utils/flush-macrotask";
import { stubViewport } from "../utils/match-media";
import { user } from "../utils/user";
import TreeViewLevels from "./TreeView.levels.test.svelte";

const heading = () => document.querySelector(".bx--tree-levels__heading");
const button = (name: string | RegExp) => screen.getByRole("button", { name });

const mount = async (props: object = {}) => {
  const result = render(TreeViewLevels, { props });
  await waitFor(() => expect(heading()).toBeInTheDocument());
  return result;
};

describe("TreeView levelsBelow", () => {
  let viewport: ReturnType<typeof stubViewport>;
  beforeEach(() => {
    viewport = stubViewport(390);
  });

  it("loads a level a page at a time", async () => {
    const answers: Array<{
      resolve: (page: { nodes: TreeNode<string>[]; total: number }) => void;
      reject: (error: Error) => void;
    }> = [];
    await mount({
      loadChildren: () =>
        new Promise((resolve, reject) => answers.push({ resolve, reject })),
    });
    await user.click(button("Logs"));
    expect(heading()).toHaveTextContent("Logs");
    answers[0].reject(new Error("503"));
    await flushMacrotask();

    await user.click(button("Load failed Try again"));
    const page = (...ids: string[]) => ({
      nodes: ids.map((id) => ({ id, text: id })),
      total: 3,
    });
    answers[1].resolve(page("1.log", "2.log"));
    await flushMacrotask();
    expect(heading()).toHaveTextContent("Logs 3");

    await user.click(button("Show 1 more 1 left"));
    answers[2].resolve(page("3.log"));
    await waitFor(() => expect(button("3.log")).toHaveFocus());
    expect(screen.queryByText(/more/)).not.toBeInTheDocument();
  });

  it("starts at a branch on its own, and leaves it on the way up", async () => {
    await mount({ rootId: "accounts" });
    expect(heading()).toHaveTextContent("accounts 1");
    await user.click(button("Back to Frankfurt"));
    expect(heading()).toHaveTextContent("Frankfurt 1");
    expect(screen.getByTestId("root")).toHaveTextContent("none");
  });

  it("goes to the level of a match, and back after the search", async () => {
    const { rerender } = await mount();
    expect(button("Frankfurt , 1 failed inside")).toBeInTheDocument();

    await rerender({ searchText: "api" });
    await waitFor(() => expect(heading()).toHaveTextContent("accounts 1"));
    expect(document.querySelector("mark")).toHaveTextContent("api");

    await rerender({ searchText: "" });
    await waitFor(() => expect(heading()).toHaveTextContent("Resources 2"));
  });

  it("goes up a level when the menu deletes its branch", async () => {
    await mount();
    await user.click(button("Frankfurt , 1 failed inside"));
    await user.click(button("Actions for Frankfurt"));
    await user.click(screen.getByRole("menuitem", { name: "Delete" }));
    await waitFor(() => expect(heading()).toHaveTextContent("Resources 1"));
    expect(button("Logs")).toHaveFocus();
  });

  it("opens no name field where there is no row for it", async () => {
    const { component } = await mount();
    component.addNode();
    await flushMacrotask();
    viewport.setWidth(1056);
    await flushMacrotask();
    expect(screen.getByRole("tree")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });
});
