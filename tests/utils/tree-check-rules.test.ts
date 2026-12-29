// @vitest-environment node
import {
  type CheckRulesNode,
  dropUnsureRules,
  onlyNodes,
  ruleFor,
  setCheckRule,
  settleUnloadedRules,
  tallyChecks,
  type TreeCheckRules,
} from "../../src/utils/tree-check-rules.js";

const tally = (nodes: CheckRulesNode[], rules: TreeCheckRules) =>
  tallyChecks(nodes, (node, inherited) => ruleFor(rules, node.id, inherited));

const frankfurt = (): CheckRulesNode[] => [
  {
    id: "frankfurt",
    nodes: [
      { id: "accounts", nodes: [{ id: "api" }, { id: "secrets" }] },
      { id: "ledger", hasChildren: true, count: 20 },
    ],
  },
  { id: "readme" },
];

describe("setCheckRule", () => {
  it("saves a whole branch without one file as two rules", () => {
    const nodes = frankfurt();
    let rules = setCheckRule(nodes, {}, "frankfurt", true);
    rules = setCheckRule(nodes, rules, "secrets", false);
    expect(rules).toEqual({ frankfurt: true, secrets: false });

    const { byId, sum } = tally(nodes, rules);
    expect(byId.get("frankfurt")).toEqual({
      checked: 21,
      total: 22,
      known: true,
      state: "mixed",
    });
    expect(sum).toEqual({ checked: 21, total: 23, known: true });

    // Checked again, the branch says it all.
    expect(setCheckRule(nodes, rules, "frankfurt", true)).toEqual({
      frankfurt: true,
    });
  });

  it("agrees with a plain list of files after random checks", () => {
    let seed = 7;
    const random = (max: number) => {
      seed = (seed * 16807) % 2147483647;
      return seed % max;
    };
    let count = 0;
    const files: string[] = [];
    const disabled = new Set<string>();
    const inside = new Map<string, string[]>();
    function build(depth: number, off: boolean): CheckRulesNode {
      const id = `n${count++}`;
      const isOff = random(12) === 0;
      if (off || isOff) disabled.add(id);
      if (depth === 0 || random(4) === 0) {
        files.push(id);
        inside.set(id, [id]);
        return { id, disabled: isOff };
      }
      const nodes = Array.from({ length: 1 + random(4) }, () =>
        build(depth - 1, off || isOff),
      );
      inside.set(
        id,
        nodes.flatMap((node) => inside.get(String(node.id)) ?? []),
      );
      return { id, disabled: isOff, nodes };
    }
    const nodes = Array.from({ length: 6 }, () => build(4, false));
    const checked = new Set<string>();
    let rules: TreeCheckRules = {};

    for (let round = 0; round < 1000; round++) {
      const id = `n${random(count)}`;
      if (disabled.has(id)) continue;
      const on = random(2) === 0;
      rules = setCheckRule(nodes, rules, id, on);
      for (const file of inside.get(id) ?? []) {
        if (disabled.has(file)) continue;
        if (on) checked.add(file);
        else checked.delete(file);
      }
    }

    const { byId, sum } = tally(nodes, rules);
    expect(sum).toEqual({
      checked: checked.size,
      total: files.length,
      known: true,
    });
    for (const [id, list] of inside) {
      expect(byId.get(id)?.checked).toBe(
        list.filter((file) => checked.has(file)).length,
      );
    }
  });

  it("leaves a disabled node inside as it is", () => {
    const nodes: CheckRulesNode[] = [
      { id: "a", nodes: [{ id: "b", disabled: true }, { id: "c" }] },
    ];
    const rules = setCheckRule(nodes, {}, "a", true);
    expect(rules).toEqual({ a: true, b: false });
    // The branch can still be cleared.
    expect(tally(nodes, rules).byId.get("a")?.state).toBe(true);
    expect(setCheckRule(nodes, rules, "a", false)).toEqual({});
  });
});

describe("rules for nodes that aren't loaded", () => {
  const saved = { "ledger-1": true, "tokyo-1": true };

  it("go when their branch is checked or cleared as a whole", () => {
    const nodes = frankfurt();
    const unsure = new Map<string, Set<string>>();
    expect(settleUnloadedRules(nodes, saved, "readme", unsure)).toBe(saved);
    expect(settleUnloadedRules(nodes, saved, "frankfurt", unsure)).toEqual({});
    expect(unsure.size).toBe(0);
  });

  it("wait for the nodes when they may be in another branch", () => {
    const tokyo = { id: "tokyo", hasChildren: true };
    const nodes = [...frankfurt(), tokyo];
    const unsure = new Map<string, Set<string>>();
    expect(settleUnloadedRules(nodes, saved, "frankfurt", unsure)).toBe(saved);

    const loaded = [
      {
        id: "frankfurt",
        nodes: [{ id: "ledger", nodes: [{ id: "ledger-1" }] }],
      },
      { id: "tokyo", nodes: [{ id: "tokyo-1" }] },
    ];
    expect(dropUnsureRules(loaded, saved, unsure)).toEqual({ "tokyo-1": true });
    expect(unsure.size).toBe(0);
  });
});

it("doesn't take an id for a rule because every object has it", () => {
  const nodes = [{ id: "constructor" }];
  expect(ruleFor({}, "constructor", false)).toBe(false);
  expect(setCheckRule(nodes, {}, "constructor", true)).toEqual({
    constructor: true,
  });
});

it("says when the number of files isn't known", () => {
  const nodes: CheckRulesNode[] = [
    { id: "a", nodes: [{ id: "b" }, { id: "c", hasChildren: true }] },
  ];
  expect(tally(nodes, { b: true }).byId.get("a")).toEqual({
    checked: 1,
    total: 1,
    known: false,
    state: "mixed",
  });
});

it("keeps only some nodes, and the parents that lead to them", () => {
  const nodes = frankfurt();
  expect(onlyNodes(nodes, new Set(["api"]))).toEqual([
    {
      id: "frankfurt",
      nodes: [{ id: "accounts", nodes: [{ id: "api" }] }],
    },
  ]);
});
