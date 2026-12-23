import { render, screen, waitFor } from "@testing-library/svelte";
import type { TreeNode } from "carbon-components-svelte/TreeView/TreeView.svelte";
import { tick } from "svelte";
import { flushMacrotask } from "../utils/flush-macrotask";
import { findRowById, treeItemById } from "../utils/tree-item-by-id";
import { user } from "../utils/user";
import TreeViewLoadChildren from "./TreeView.loadChildren.test.svelte";

type Page = { offset: number; limit: number; signal: AbortSignal };
type Result = { nodes: TreeNode[]; total?: number };

/** A server whose answers the test gives, in the order they were asked for. */
function createServer() {
  const requests: Array<
    Page & {
      id: TreeNode["id"] | undefined;
      answer: (result: Result) => Promise<void>;
      fail: () => Promise<void>;
    }
  > = [];
  const ask = (id: TreeNode["id"] | undefined, page: Page) =>
    new Promise<Result>((resolve, reject) => {
      requests.push({
        ...page,
        id,
        answer: async (result) => {
          resolve(result);
          await flushMacrotask();
        },
        fail: async () => {
          reject(new Error("503"));
          await flushMacrotask();
        },
      });
    });
  return {
    requests,
    loadChildren: (node: TreeNode, page: Page) => ask(node.id, page),
    loadNodes: (page: Page) => ask(undefined, page),
  };
}

const logs = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => ({
    id: `log-${from + i}`,
    text: `${from + i}.log`,
  }));

const placeholders = () =>
  document.querySelectorAll(".bx--tree-node--placeholder").length;

const status = () => screen.getByRole("status");

const row = (name: string) => screen.getByRole("treeitem", { name });

describe("TreeView loadChildren", () => {
  it.each([
    ["recursive", undefined],
    ["virtualized", { containerHeight: 640 }],
  ])("loads a long branch a page at a time (%s)", async (_, virtualize) => {
    const server = createServer();
    render(TreeViewLoadChildren, {
      loadChildren: server.loadChildren,
      virtualize,
    });
    expect(server.requests).toHaveLength(0);

    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(server.requests).toMatchObject([
      { id: "logs", offset: 0, limit: 2 },
    ]);
    expect(treeItemById("logs")).toHaveAttribute("aria-busy", "true");
    expect(placeholders()).toBe(1);
    // Nothing to go to yet.
    await user.keyboard("{ArrowRight}");
    expect(treeItemById("logs")).toHaveFocus();

    await server.requests[0].answer({ nodes: logs(1, 2), total: 5 });
    expect(placeholders()).toBe(0);
    expect(treeItemById("logs")).not.toHaveAttribute("aria-busy");
    expect(treeItemById("log-2")).toHaveAttribute("aria-setsize", "5");
    await waitFor(() =>
      expect(status()).toHaveTextContent("Logs: 2 of 5 loaded"),
    );

    await user.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
    expect(row("Show 2 more, 3 left")).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(server.requests[1]).toMatchObject({ offset: 2, limit: 2 });
    expect(row("Loading 2 more")).toHaveFocus();

    await server.requests[1].answer({ nodes: logs(3, 4), total: 5 });
    await waitFor(() => expect(treeItemById("log-3")).toHaveFocus());
    expect(row("Show 1 more, 1 left")).toBeInTheDocument();

    // Arrow keys go on from there: log-4, "Show 1 more", Metrics.
    await user.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
    expect(treeItemById("metrics")).toHaveFocus();
  });

  it.each([
    ["recursive", undefined],
    ["virtualized", true as const],
  ])("asks again for a branch that failed (%s)", async (_, virtualize) => {
    const server = createServer();
    render(TreeViewLoadChildren, {
      loadChildren: server.loadChildren,
      expandedIds: ["logs"],
      virtualize,
    });
    await server.requests[0].fail();
    await waitFor(() =>
      expect(status()).toHaveTextContent("Logs: couldn't load"),
    );

    await user.click(row("Load failed, Try again"));
    expect(row("Loading")).toHaveFocus();
    await server.requests[1].fail();
    expect(row("Load failed, Try again")).toHaveFocus();

    await user.keyboard(" ");
    await server.requests[2].answer({ nodes: logs(1, 1) });
    await waitFor(() => expect(treeItemById("log-1")).toHaveFocus());
    expect(screen.getAllByRole("treeitem")).toHaveLength(3);
  });

  it("keeps the loaded rows when a later page fails", async () => {
    const server = createServer();
    render(TreeViewLoadChildren, {
      loadChildren: server.loadChildren,
      expandedIds: ["logs"],
    });
    await server.requests[0].answer({ nodes: logs(1, 2), total: 4 });
    await user.click(row("Show 2 more, 2 left"));
    await server.requests[1].fail();

    expect(treeItemById("log-2")).toBeInTheDocument();
    await user.click(row("Load failed, Try again"));
    expect(server.requests[2]).toMatchObject({ offset: 2 });
  });

  it.each([
    ["recursive", undefined],
    ["virtualized", true as const],
  ])(
    "skips the text of an empty branch with arrow keys (%s)",
    async (_, virtualize) => {
      const server = createServer();
      render(TreeViewLoadChildren, {
        loadChildren: server.loadChildren,
        expandedIds: ["logs"],
        virtualize,
      });
      await server.requests[0].answer({ nodes: [] });

      expect(row("No logs yet")).toHaveAttribute("aria-disabled", "true");
      await waitFor(() => expect(status()).toHaveTextContent("Logs is empty"));
      await user.tab();
      await user.keyboard("{ArrowRight}");
      expect(treeItemById("logs")).toHaveFocus();
      await user.keyboard("{ArrowDown}");
      expect(treeItemById("metrics")).toHaveFocus();
    },
  );

  it("keeps room for the children a node says it has", () => {
    const server = createServer();
    render(TreeViewLoadChildren, {
      loadChildren: server.loadChildren,
      expandedIds: ["few", "many"],
      nodes: [
        { id: "few", text: "Few", hasChildren: true, count: 2 },
        { id: "many", text: "Many", hasChildren: true, count: 230 },
      ],
    });
    // Two for "Few"; a page and "Show 2 more" for "Many".
    expect(placeholders()).toBe(5);
  });

  it("stops the request of a branch that closes", async () => {
    const server = createServer();
    const { component } = render(TreeViewLoadChildren, {
      loadChildren: server.loadChildren,
      expandedIds: ["logs"],
    });
    component.expandedIds = [];
    await tick();
    expect(server.requests[0].signal.aborted).toBe(true);
    await server.requests[0].answer({ nodes: logs(1, 2) });
    expect(findRowById("log-1")).toBeNull();

    component.expandedIds = ["logs"];
    await tick();
    expect(server.requests).toHaveLength(2);
    await server.requests[1].answer({ nodes: logs(1, 2) });

    // Loaded once, it opens with its rows.
    component.expandedIds = [];
    await tick();
    component.expandedIds = ["logs"];
    await tick();
    expect(server.requests).toHaveLength(2);
    expect(treeItemById("log-1")).toBeInTheDocument();
  });

  it("loads a nested branch only once it is in view", async () => {
    const server = createServer();
    const { component } = render(TreeViewLoadChildren, {
      loadChildren: server.loadChildren,
      expandedIds: ["2026"],
      nodes: [
        {
          id: "logs",
          text: "Logs",
          nodes: [{ id: "2026", text: "2026", hasChildren: true }],
        },
        { id: "own", text: "Own", hasChildren: true, nodes: logs(8, 9) },
      ],
    });
    expect(server.requests).toHaveLength(0);

    component.expandedIds = ["2026", "logs", "own"];
    await tick();
    expect(server.requests).toMatchObject([{ id: "2026" }]);
  });

  it("loads a branch on its own, though its parent is closed", async () => {
    const server = createServer();
    render(TreeViewLoadChildren, {
      nodes: [
        {
          id: "app",
          text: "App",
          nodes: [{ id: "logs", text: "Logs", hasChildren: true }],
        },
      ],
      loadChildren: server.loadChildren,
      expandedIds: ["logs"],
      rootId: "logs",
    });
    await flushMacrotask();
    expect(server.requests).toMatchObject([{ id: "logs", offset: 0 }]);
  });

  it("loads the branch a new node's name field opens in", async () => {
    const server = createServer();
    const { component } = render(TreeViewLoadChildren, {
      loadChildren: server.loadChildren,
    });
    component.addNode("logs");
    await flushMacrotask();
    expect(server.requests).toMatchObject([{ id: "logs", offset: 0 }]);

    await server.requests[0].answer({ nodes: logs(1, 2) });
    expect(treeItemById("log-2")).toBeInTheDocument();
    expect(screen.getByRole("textbox")).toBeInTheDocument();
  });

  it("opens no menu on the row of a branch", async () => {
    const server = createServer();
    render(TreeViewLoadChildren, {
      loadChildren: server.loadChildren,
      expandedIds: ["logs"],
      virtualize: true,
    });
    await server.requests[0].answer({ nodes: logs(1, 2), total: 5 });
    const openMenu = () => document.querySelector(".bx--menu--open");

    await user.tab();
    await user.keyboard(
      "{ArrowDown}{ArrowDown}{ArrowDown}{Shift>}{F10}{/Shift}",
    );
    expect(row("Show 2 more, 3 left")).toHaveFocus();
    expect(openMenu()).toBeNull();

    await user.keyboard("{ArrowUp}{Shift>}{F10}{/Shift}");
    await waitFor(() => expect(openMenu()).not.toBeNull());
  });

  it("aborts requests on unmount", () => {
    const server = createServer();
    const { unmount } = render(TreeViewLoadChildren, {
      loadChildren: server.loadChildren,
      expandedIds: ["logs"],
    });
    unmount();
    expect(server.requests[0].signal.aborted).toBe(true);
  });

  it("reloads a branch from its first page", async () => {
    const server = createServer();
    const { component } = render(TreeViewLoadChildren, {
      loadChildren: server.loadChildren,
      expandedIds: ["logs"],
    });
    await server.requests[0].answer({ nodes: logs(1, 2) });

    await user.click(treeItemById("log-1"));
    component.reloadNode("logs");
    await flushMacrotask();
    expect(findRowById("log-1")).toBeNull();
    expect(treeItemById("logs")).toHaveFocus();
    expect(placeholders()).toBe(2);
    expect(server.requests[1]).toMatchObject({ id: "logs", offset: 0 });
    await server.requests[1].answer({ nodes: logs(2, 2) });
    expect(treeItemById("log-2")).toBeInTheDocument();
  });

  it("keeps the rows in view in place when others arrive above them", async () => {
    const server = createServer();
    render(TreeViewLoadChildren, {
      loadChildren: server.loadChildren,
      expandedIds: ["logs"],
      pageSize: 50,
      virtualize: { containerHeight: 320 },
      nodes: [
        { id: "logs", text: "Logs", hasChildren: true },
        ...Array.from({ length: 100 }, (_, i) => ({ id: i, text: `${i}` })),
      ],
    });
    const tree = screen.getByRole("tree");
    tree.scrollTop = 1600;
    tree.dispatchEvent(new Event("scroll"));
    await tick();

    await server.requests[0].answer({ nodes: logs(1, 50) });
    // One placeholder became 50 rows of 32px.
    expect(tree.scrollTop).toBe(1600 + 49 * 32);
  });

  it("translates its texts", async () => {
    const server = createServer();
    render(TreeViewLoadChildren, {
      loadChildren: server.loadChildren,
      expandedIds: ["logs"],
      translateWithId: (id, { count }) => `${id} ${count ?? ""}`.trim(),
    });
    await server.requests[0].answer({ nodes: logs(1, 2), total: 9 });
    expect(row("showMore 2, itemsLeft 7")).toBeInTheDocument();
  });
});

describe("TreeView loadNodes", () => {
  it("shows a tree that loads, fails, and loads again", async () => {
    const server = createServer();
    const { container } = render(TreeViewLoadChildren, {
      loadNodes: server.loadNodes,
    });
    expect(screen.queryByRole("tree")).not.toBeInTheDocument();
    expect(container.querySelector(".bx--tree__skeleton")).not.toBeNull();

    await server.requests[0].fail();
    expect(
      screen.getByText("Couldn't load Resources", { selector: "p" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    await server.requests[1].fail();
    expect(screen.getByRole("button", { name: "Try again" })).toHaveFocus();

    await user.keyboard("{Enter}");
    await server.requests[2].answer({ nodes: logs(1, 2), total: 3 });
    expect(treeItemById("log-1")).toHaveFocus();
    expect(row("Show 1 more, 1 left")).toHaveAttribute("aria-level", "1");
  });

  it('shows "Show more" of the top level only with the whole tree', async () => {
    const server = createServer();
    const { rerender } = render(TreeViewLoadChildren, {
      nodes: [],
      loadNodes: server.loadNodes,
    });
    await server.requests[0].answer({
      nodes: [{ id: "app", text: "App", nodes: [{ id: "web", text: "Web" }] }],
      total: 3,
    });
    expect(row("Show 2 more, 2 left")).toBeInTheDocument();

    await rerender({ rootId: "app" });
    expect(treeItemById("app")).toHaveAttribute("aria-setsize", "1");
    expect(screen.queryByText("Show 2 more")).not.toBeInTheDocument();
  });

  it("shows a text when there is nothing to load", async () => {
    const server = createServer();
    render(TreeViewLoadChildren, {
      loadNodes: server.loadNodes,
      emptyText: "No resources yet",
    });
    await server.requests[0].answer({ nodes: [] });
    expect(screen.getByText("No resources yet")).toBeInTheDocument();
    await waitFor(() =>
      expect(status()).toHaveTextContent("Resources is empty"),
    );
  });
});
