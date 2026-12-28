// @vitest-environment node
// @depends-on src/**

// Svelte reruns a `$:` statement or an expression in the markup only when a
// name written in it changes. A prop that a local function reads is not such
// a name: `$: label = labelOf(item)` keeps the old label when `labelOf` reads
// `itemToString` and only `itemToString` changes. Pass what the function
// reads: `labelOf(item, itemToString)`.
import {
  analyzeScopes,
  type AST,
  type Binding,
  parse,
  type Reference,
  SKIP,
  walk,
} from "svelte-ast";

const sources = import.meta.glob<string>("../src/**/*.svelte", {
  query: "?raw",
  import: "default",
  eager: true,
});

/** Inputs that are hidden on purpose, by component and name, with why. */
const ALLOWED: Record<string, Record<string, string>> = {
  "Popover/Popover.svelte": {
    ref: "a `bind:this` name in `$:` reruns it on each update",
  },
  "TooltipDefinition/TooltipDefinition.svelte": {
    ref: "a `bind:this` name in `$:` reruns it on each update",
  },
  "TreeView/TreeView.svelte": {
    cachedNodeMap: "rebuilt from `editedNodes`, which is named",
    cachedParentIdById: "rebuilt from `editedNodes`, which is named",
  },
  "TreeView/TreeViewMove.svelte": {
    $layoutDirection: "read again as the pointer moves",
    tree: "read again as the pointer moves",
  },
  "TreeViewGrid/TreeViewGrid.svelte": {
    expandedSet: "read only by the callers that leave out `expanded`",
    selectedSet: "read only by the callers that leave out `selected`",
  },
  "UserAvatarGroup/UserAvatarGroup.svelte": {
    max: "read only by the first render",
    total: "read only by the first render",
    overflowTooltipText: "read only by the first render",
  },
};

const isFunction = (node: AST.SvelteNode) =>
  node.type === "ArrowFunctionExpression" ||
  node.type === "FunctionExpression" ||
  node.type === "FunctionDeclaration";

/** A function that's made here but runs later: a handler, a returned one. */
function runsLater(node: AST.SvelteNode, parent: AST.SvelteNode | null) {
  if (!isFunction(node) || !parent) return false;
  if (parent.type === "CallExpression") {
    return parent.callee !== node && parent.callee.type === "Identifier";
  }
  return (
    parent.type === "Property" ||
    parent.type === "ReturnStatement" ||
    parent.type === "ArrowFunctionExpression" ||
    parent.type === "ExpressionTag"
  );
}

const MARKUP_EXPRESSION =
  /^(ExpressionTag|HtmlTag|ConstTag|RenderTag|SpreadAttribute|IfBlock|EachBlock|KeyBlock|AwaitBlock|ClassDirective|UseDirective)$/;

function hiddenInputs(source: string) {
  const ast = parse(source, { css: false, comments: false });
  const { instance } = analyzeScopes(ast);
  const references = new Map<unknown, Reference>();
  const functions = new Map<Binding, AST.SvelteNode>();
  /** The names whose change reruns what names them. */
  const inputs = new Set<Binding>();
  for (const binding of instance.declarations.values()) {
    for (const reference of binding.references) {
      references.set(reference.node, reference);
    }
    if (
      binding.initial &&
      isFunction(binding.initial) &&
      (binding.kind === "function" || binding.kind === "const")
    )
      functions.set(binding, binding.initial);
    if (binding.kind === "reactive" || (binding.prop && binding.kind === "let"))
      inputs.add(binding);
  }
  for (const node of ast.instance?.content.body ?? []) {
    if (node.type !== "LabeledStatement" || node.label.name !== "$") continue;
    walk(node.body, {
      enter(child) {
        const reference = references.get(child);
        if (reference?.writes && reference.binding)
          inputs.add(reference.binding);
      },
    });
  }

  /** The names `root` reads as it runs, and the local functions it calls. */
  function readsOf(root: AST.SvelteNode) {
    const names = new Set<string>();
    const calls = new Set<Binding>();
    walk(root, {
      enter(node, parent) {
        if (node !== root && runsLater(node, parent)) return SKIP;
        const reference = references.get(node);
        const binding = reference?.binding;
        if (!reference?.reads || !binding) return;
        if (functions.has(binding)) {
          if (parent?.type === "CallExpression") calls.add(binding);
        } else if (reference.store) names.add(`$${binding.name}`);
        else if (inputs.has(binding)) names.add(binding.name);
      },
    });
    return { names, calls };
  }

  function readsOfCalls(calls: Set<Binding>, seen = new Set<Binding>()) {
    const names = new Set<string>();
    for (const call of calls) {
      if (seen.has(call)) continue;
      seen.add(call);
      const reads = readsOf(functions.get(call) as AST.SvelteNode);
      for (const name of reads.names) names.add(name);
      for (const name of readsOfCalls(reads.calls, seen)) names.add(name);
    }
    return names;
  }

  /** Every name written in `root`, wherever it is. */
  function namesIn(root: AST.SvelteNode) {
    const names = new Set<string>();
    walk(root, {
      enter(node) {
        const reference = references.get(node);
        if (reference?.binding)
          names.add(`${reference.store ? "$" : ""}${reference.binding.name}`);
      },
    });
    return names;
  }

  const found: { line: number; code: string; names: string[] }[] = [];
  type Site = Exclude<AST.SvelteNode, AST.Fragment>;
  function check(site: Site) {
    const named = namesIn(site);
    const names = [...readsOfCalls(readsOf(site).calls)].filter(
      (name) => !named.has(name),
    );
    if (names.length === 0) return;
    found.push({
      line: source.slice(0, site.start).split("\n").length,
      code: source
        .slice(site.start, site.end)
        .replace(/\s+/g, " ")
        .slice(0, 60),
      names,
    });
  }

  for (const node of ast.instance?.content.body ?? []) {
    if (
      node.type !== "LabeledStatement" ||
      node.label.name !== "$" ||
      node.body.type !== "ExpressionStatement"
    )
      continue;
    const { expression } = node.body;
    if (expression.type === "AssignmentExpression") check(expression);
    // The call itself may be meant to run less often than its inputs change.
    else if (expression.type === "CallExpression")
      for (const argument of expression.arguments) check(argument);
  }
  walk(ast.fragment, {
    enter(node) {
      if (node.type === "OnDirective") return SKIP;
      if (!MARKUP_EXPRESSION.test(node.type)) return;
      if (node.type === "ConstTag") check(node.declaration);
      else if (node.type === "IfBlock") check(node.test);
      else if ("expression" in node && node.expression)
        check(node.expression as Site);
    },
  });
  return found;
}

describe("hidden inputs", () => {
  it("names each prop that an expression depends on", () => {
    const hidden: string[] = [];
    const allowed = new Set<string>();
    for (const [path, source] of Object.entries(sources)) {
      const file = path.replace("../src/", "");
      for (const { line, code, names } of hiddenInputs(source))
        for (const name of names)
          if (ALLOWED[file]?.[name]) allowed.add(`${file} ${name}`);
          else hidden.push(`src/${file}:${line} hides ${name}: ${code}`);
    }
    expect(hidden).toEqual([]);
    // An entry that nothing matches is stale, or the check stopped working.
    expect([...allowed].sort()).toEqual(
      Object.entries(ALLOWED)
        .flatMap(([file, names]) =>
          Object.keys(names).map((name) => `${file} ${name}`),
        )
        .sort(),
    );
  });
});
