import { render, screen } from "@testing-library/svelte";
import type { TreeNode } from "carbon-components-svelte/TreeView/TreeView.svelte";
import { tick } from "svelte";
import { flushMacrotask } from "../utils/flush-macrotask";
import { findRowById, treeItemById } from "../utils/tree-item-by-id";
import { user } from "../utils/user";
import TreeViewCheckRules from "./TreeView.checkRules.test.svelte";
import TreeViewCheckedCountMenu from "./TreeView.checkedCountMenu.test.svelte";

const nodes: TreeNode[] = [
  {
    id: "frankfurt",
    text: "Frankfurt",
    nodes: [
      {
        id: "accounts",
        text: "accounts",
        nodes: [
          { id: "api", text: "api.yaml" },
          { id: "secrets", text: "secrets.yaml" },
          { id: "worker", text: "worker.yaml" },
        ],
      },
      { id: "ledger", text: "ledger", hasChildren: true, count: 20 },
    ],
  },
  { id: "readme", text: "readme.md" },
];

const press = async (id: string) => {
  const checkbox = treeItemById(id).querySelector(".bx--checkbox-label");
  assert(checkbox instanceof HTMLElement);
  await user.click(checkbox);
};

const state = (id: string) => treeItemById(id).getAttribute("aria-checked");

describe.each([
  ["recursive", undefined],
  ["virtualized", true as const],
])("checkRules (%s)", (_, virtualize) => {
  it("saves a branch without one node as two rules", async () => {
    const { component } = render(TreeViewCheckRules, {
      nodes,
      virtualize,
      checkRules: {},
      expandedIds: ["frankfurt", "accounts"],
    });
    await press("frankfurt");
    await press("secrets");

    expect(component.checkRules).toEqual({ frankfurt: true, secrets: false });
    expect(component.checkedIds).toEqual(["api", "worker", "ledger"]);
    expect(component.checkedCount).toEqual({
      checked: 22,
      total: 24,
      known: true,
    });
    expect(state("frankfurt")).toBe("mixed");
    expect(
      screen.getByRole("treeitem", { name: /^accounts, 2 of 3 checked/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("treeitem", { name: /^Frankfurt, 22 of 23 checked/ }),
    ).toBeInTheDocument();
    // A branch that is checked as a whole has no count.
    expect(treeItemById("ledger").textContent?.trim()).toBe("ledger");
  });

  it("follows rules set by the page, also for a node added later", async () => {
    const { component } = render(TreeViewCheckRules, {
      nodes,
      virtualize,
      checkRules: { frankfurt: true },
      expandedIds: ["frankfurt"],
    });
    await tick();
    expect(state("frankfurt")).toBe("true");

    component.nodes = [
      {
        ...nodes[0],
        nodes: [...(nodes[0].nodes ?? []), { id: "new", text: "new.yaml" }],
      },
      nodes[1],
    ];
    await tick();
    expect(state("new")).toBe("true");

    component.checkRules = {};
    await tick();
    expect(state("frankfurt")).toBe("false");
    expect(component.checkedIds).toEqual([]);
    expect(component.checkedCount?.checked).toBe(0);
  });

  it("shows only checked nodes, and keeps one that is cleared", async () => {
    const { component } = render(TreeViewCheckRules, {
      nodes,
      virtualize,
      checkRules: { api: true, worker: true },
      expandedIds: ["frankfurt", "accounts"],
    });
    component.checkedOnly = true;
    await tick();
    const rows = () =>
      ["frankfurt", "accounts", "api", "secrets", "worker", "ledger", "readme"]
        .filter((id) => findRowById(id))
        .join();
    expect(rows()).toBe("frankfurt,accounts,api,worker");
    // The counts are still for the whole branch.
    expect(treeItemById("accounts")).toHaveTextContent("2 of 3");

    await press("worker");
    expect(state("worker")).toBe("false");
    expect(component.checkRules).toEqual({ api: true });

    component.checkedOnly = false;
    await tick();
    expect(rows()).toBe("frankfurt,accounts,api,secrets,worker,ledger,readme");
  });

  it("shows only the checked nodes of a branch on its own", async () => {
    render(TreeViewCheckRules, {
      nodes,
      virtualize,
      checkRules: { api: true, readme: true },
      expandedIds: ["accounts"],
      checkedOnly: true,
      rootId: "accounts",
    });
    await tick();
    expect(
      screen.getAllByRole("treeitem").map((row) => row.dataset.treeRowId),
    ).toEqual(["accounts", "api"]);
  });

  it("leaves out a badge that repeats the total of the count", async () => {
    const files = ["a", "b"].map((id) => ({ id, text: id }));
    const { component } = render(TreeViewCheckRules, {
      nodes: [
        { id: "same", text: "same", badge: 2, nodes: files },
        {
          id: "described",
          text: "described",
          badge: 2,
          badgeDescription: "2 alerts",
          nodes: files.map((file) => ({ ...file, id: `${file.id}2` })),
        },
      ],
      virtualize,
      checkedIds: ["a", "a2"],
    });
    await tick();
    const badge = (id: string) =>
      treeItemById(id).querySelector(".bx--tree-node__badge")?.textContent;
    expect(badge("same")).toBeUndefined();
    expect(badge("described")).toBe("2");

    component.checkedIds = [];
    await tick();
    expect(badge("same")).toBe("2");
  });

  it("shows a node that is added to the checked ones", async () => {
    const { component } = render(TreeViewCheckRules, {
      nodes: nodes[0].nodes,
      virtualize,
      checkRules: { api: true },
      expandedIds: ["accounts"],
      checkedOnly: true,
      onAdd: (text) => {
        component.nodes = [{ id: "new", text }, ...(component.nodes ?? [])];
      },
    });
    await tick();
    component.addNode(null);
    const field = await screen.findByRole("textbox");
    await user.type(field, "notes.md{Enter}");
    await flushMacrotask();
    expect(treeItemById("new")).toHaveFocus();
    expect(state("new")).toBe("false");
  });
});

it("checks a branch before it loads, and one node in it after that", async () => {
  const { component } = render(TreeViewCheckRules, {
    nodes: [
      { id: "logs", text: "Logs", hasChildren: true },
      { id: "tokyo", text: "Tokyo", hasChildren: true },
    ],
    checkRules: { "log-1": false, "tokyo-1": true },
    loadChildren: (node, { offset }) =>
      Promise.resolve({
        nodes: [1, 2].map((n) => ({
          id: `${node.id === "logs" ? "log" : "tokyo"}-${offset + n}`,
          text: `${offset + n}`,
        })),
        total: 5,
      }),
  });
  await press("logs");
  // It can't tell yet which branch these are in.
  expect(component.checkRules).toEqual({
    logs: true,
    "log-1": false,
    "tokyo-1": true,
  });

  component.expandedIds = ["logs"];
  await flushMacrotask();
  expect(component.checkRules).toEqual({ logs: true, "tokyo-1": true });
  expect(state("log-1")).toBe("true");

  await press("log-2");
  expect(component.checkRules).toEqual({
    logs: true,
    "tokyo-1": true,
    "log-2": false,
  });
  expect(treeItemById("logs")).toHaveTextContent("4 of 5");
  expect(component.checkedCount).toEqual({
    checked: 4,
    total: 5,
    known: false,
  });
});

it("says the count of a row that has a menu", async () => {
  render(TreeViewCheckedCountMenu);
  await tick();
  expect(
    screen.getByRole("treeitem", { name: "accounts , 1 of 2 checked , 2h" }),
  ).toBeInTheDocument();
});

it("counts without rules, and says when there is more", async () => {
  const { component } = render(TreeViewCheckRules, {
    nodes: [
      {
        id: "a",
        text: "a",
        nodes: [
          { id: "b", text: "b" },
          { id: "c", text: "c", hasChildren: true },
        ],
      },
    ],
    checkedIds: ["b"],
  });
  await tick();
  expect(treeItemById("a")).toHaveTextContent("1 of 1+");
  expect(component.checkRules).toBeUndefined();

  component.translateWithId = (id, { checked, total, value }) =>
    id === "checkedCountLabel" ? `${value} markiert` : `${checked}/${total}`;
  await tick();
  expect(
    screen.getByRole("treeitem", { name: /^a, 1\/1 markiert/ }),
  ).toBeInTheDocument();
});
