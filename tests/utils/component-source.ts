import {
  type AST,
  type Expression,
  parse,
  parseExports,
  type SimpleCallExpression,
  walk,
} from "svelte-ast";

/**
 * What a component's source declares and renders, read from its AST, so a
 * comment or a string that mentions `<button>` or `export let` isn't code.
 */
export type ComponentSource = {
  ast: AST.Root;
  /** Each `export let` prop, with its default, or `null` without one. */
  props: Map<string, Expression | null>;
  /** Each default import, by its local name, to its module specifier. */
  defaultImports: Map<string, string>;
  /** The names of the HTML elements the markup renders: `button`, `a`. */
  elements: Set<string>;
  /**
   * The attributes the markup sets on elements and components, by name:
   * the text of each quoted value without an expression, `null` for any
   * other.
   */
  attributes: Map<string, (string | null)[]>;
  /**
   * How often each name appears in the scripts and the markup, as an
   * identifier or a component's tag.
   */
  names: Map<string, number>;
  /** The names of the `use:` actions. */
  actions: Set<string>;
  /** The calls to a function by its name, such as `setContext(...)`. */
  calls: Map<string, SimpleCallExpression[]>;
};

const CURRENT_DIRECTORY = /^\.\//;

const push = <K, V>(map: Map<K, V[]>, key: K, value: V) => {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
};

const count = (map: Map<string, number>, name: string) =>
  map.set(name, (map.get(name) ?? 0) + 1);

const staticValue = (value: AST.Attribute["value"]) =>
  Array.isArray(value) && value.every((part) => part.type === "Text")
    ? value.map((part) => part.data).join("")
    : null;

/** Parses a `.svelte` file's source. */
export function parseComponent(source: string): ComponentSource {
  const ast = parse(source, { css: false, comments: false });
  const component: ComponentSource = {
    ast,
    props: new Map(),
    defaultImports: new Map(),
    elements: new Set(),
    attributes: new Map(),
    names: new Map(),
    actions: new Set(),
    calls: new Map(),
  };

  for (const script of [ast.module, ast.instance]) {
    for (const statement of script?.content.body ?? []) {
      if (statement.type === "ImportDeclaration") {
        for (const specifier of statement.specifiers) {
          if (specifier.type === "ImportDefaultSpecifier") {
            component.defaultImports.set(
              specifier.local.name,
              String(statement.source.value),
            );
          }
        }
      }
      if (
        script === ast.instance &&
        statement.type === "ExportNamedDeclaration" &&
        statement.declaration?.type === "VariableDeclaration" &&
        statement.declaration.kind === "let"
      ) {
        for (const { id, init } of statement.declaration.declarations) {
          if (id.type === "Identifier") {
            component.props.set(id.name, init ?? null);
          }
        }
      }
    }
  }

  walk(ast, {
    enter(node, parent) {
      switch (node.type) {
        case "RegularElement":
          component.elements.add(node.name);
          break;
        case "Attribute":
          if (parent?.type !== "Script") {
            push(component.attributes, node.name, staticValue(node.value));
          }
          break;
        case "Component":
        case "Identifier":
          count(component.names, node.name);
          break;
        case "UseDirective":
          component.actions.add(node.name);
          break;
        case "CallExpression":
          if (node.callee.type === "Identifier") {
            push(component.calls, node.callee.name, node);
          }
          break;
      }
    },
  });

  return component;
}

/**
 * The components a barrel such as `src/index.js` exports as
 * `export { default as Name } from "./Name/Name.svelte"`, by name, to the
 * file's path relative to the barrel: `Name/Name.svelte`.
 */
export function barrelComponents(source: string): Map<string, string> {
  return new Map(
    parseExports(source)
      .reExports.filter(
        (entry) =>
          entry.imported === "default" && entry.source.endsWith(".svelte"),
      )
      .map((entry) => [
        entry.name,
        entry.source.replace(CURRENT_DIRECTORY, ""),
      ]),
  );
}
