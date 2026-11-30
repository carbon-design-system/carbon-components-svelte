import { type AST, parseModule, walk } from "svelte-ast";
import types from "../../src/utils/icon-context.d.ts?raw";
import { parseComponent } from "./component-source";

// An icon is swappable everywhere the library draws it or nowhere: every
// component that imports a built-in icon draws it through
// `getIconContext`, under the name `IconName` lists.

const sources = import.meta.glob<string>("../../src/**/*.svelte", {
  query: "?raw",
  import: "default",
  eager: true,
});

const ICON_IMPORT = /^(?:\.\.\/)+icons\/(\w+)\.svelte$/;

/** Names `IconName` lists. */
const iconNames = new Set<string>();
walk(parseModule(types, { dts: true }), {
  enter(node) {
    if (
      node.type === "TSTypeAliasDeclaration" &&
      node.id.name === "IconName" &&
      node.typeAnnotation.type === "TSUnionType"
    ) {
      for (const member of node.typeAnnotation.types) {
        if (
          member.type === "TSLiteralType" &&
          member.literal.type === "Literal" &&
          typeof member.literal.value === "string"
        ) {
          iconNames.add(member.literal.value);
        }
      }
    }
  },
});

/**
 * The fallbacks a component destructures from `getIconContext()`, as in
 * `const { Close: CloseIcon = BuiltinClose } = getIconContext()`: each
 * fallback's name, to the key and the local name it's read as.
 */
const fallbacks = (ast: AST.Root) => {
  const found = new Map<string, { key: string; local: string }>();
  walk(ast, {
    enter(node) {
      if (
        node.type !== "VariableDeclarator" ||
        node.id.type !== "ObjectPattern" ||
        node.init?.type !== "CallExpression" ||
        node.init.callee.type !== "Identifier" ||
        node.init.callee.name !== "getIconContext"
      ) {
        return;
      }
      for (const property of node.id.properties) {
        if (
          property.type === "Property" &&
          property.key.type === "Identifier" &&
          property.value.type === "AssignmentPattern" &&
          property.value.left.type === "Identifier" &&
          property.value.right.type === "Identifier"
        ) {
          found.set(property.value.right.name, {
            key: property.key.name,
            local: property.value.left.name,
          });
        }
      }
    },
  });
  return found;
};

const components = new Map(
  Object.entries(sources)
    .filter(([path]) => !path.includes("/src/icons/"))
    .map(([path, source]) => {
      const component = parseComponent(source);
      return [
        path,
        { ...component, fallbacks: fallbacks(component.ast) },
      ] as const;
    }),
);

const uses = [...components].flatMap(([path, component]) =>
  [...component.defaultImports].flatMap(([binding, specifier]) => {
    const file = ICON_IMPORT.exec(specifier)?.[1];
    return file ? [{ path, component, binding, file }] : [];
  }),
);

describe("setIconContext coverage", () => {
  it("finds the built-in icons components import", () => {
    expect(uses.length).toBeGreaterThan(100);
  });

  it("draws every built-in icon through getIconContext", () => {
    const problems: string[] = [];
    for (const { path, component, binding, file } of uses) {
      const where = `${path.replace(/.*\/src\//, "src/")}: ${file}`;
      if (!binding.startsWith("Builtin")) {
        problems.push(`${where} is imported as ${binding}, not Builtin…`);
        continue;
      }
      const local = binding.slice("Builtin".length);
      const swap = component.fallbacks.get(binding);
      if (swap?.local !== local) {
        problems.push(`${where} isn't read from getIconContext()`);
        continue;
      }
      if (!iconNames.has(swap.key))
        problems.push(`${where}: IconName lacks "${swap.key}"`);
      // Only the import and the fallback name the built-in icon.
      if (component.names.get(binding) !== 2) {
        problems.push(`${where} draws ${binding} outside getIconContext`);
      }
    }
    expect(problems).toEqual([]);
  });

  it("calls getIconContext once per component", () => {
    const counts = [...new Set(uses.map(({ path }) => path))].map((path) => [
      path,
      components.get(path)?.calls.get("getIconContext")?.length,
    ]);
    expect(counts.filter(([, count]) => count !== 1)).toEqual([]);
  });

  it("lists in IconName only icons a component draws", () => {
    const keys = new Set(
      uses.map(
        ({ component, binding }) =>
          component.fallbacks.get(binding)?.key ??
          binding.slice("Builtin".length),
      ),
    );
    expect([...iconNames].filter((name) => !keys.has(name))).toEqual([]);
  });
});
