// @vitest-environment node
// @depends-on src/**
import {
  type ComponentSource,
  parseComponent,
} from "../utils/component-source";
import { sources } from "../utils/component-sources";

// A parent whose children draw ids with `useId` and read its context must
// start an id scope, or an `id` on the parent leaves the children's ids
// random. Nothing else enforces the opt-in: the family sweeps only cover the
// families listed in `families.ts`.

/** Parents that need no scope of their own, and why. */
const EXEMPT: Record<string, string> = {
  // Ambient context: the children are independent controls, not parts of
  // one component. A root scope covers them.
  "AILabel/Decorator": "ambient",
  "ComposedModal/ComposedModal": "ambient",
  "ComposedModal/ModalBody": "ambient",
  "FilterPanel/FilterFlyout": "ambient",
  "FluidForm/FluidForm": "ambient",
  "Form/Form": "ambient",
  "Heading/Section": "ambient",
  "InputGroup/InputGroup": "ambient",
  "Layer/Layer": "ambient",
  "Modal/Modal": "ambient",
  "ShortcutProvider/ShortcutProvider": "ambient",
  "UIShell/Header": "ambient",
  "UIShell/SideNav": "ambient",
  "viz/Chart/ChartColors": "ambient",
  "SidePanel/SidePanel": "ambient",
  // Groups that only render inside a parent that starts the scope.
  "ActionBar/ActionBarGroup": "inside ActionBar",
  "ContextMenu/ContextMenuGroup": "inside ContextMenu",
  "ContextMenu/ContextMenuRadioGroup": "inside ContextMenu",
  "Menu/MenuItemGroup": "inside Menu",
  "Menu/MenuItemRadioGroup": "inside Menu",
  "SearchMenu/SearchMenuGroup": "inside SearchMenu or HeaderSearch",
  // Its ContextMenu starts the scope.
  "TreeView/TreeViewMenu": "around ContextMenu",
  // Its TreeView starts the scope.
  "FileTree/FileTree": "around TreeView",
  // The OverflowMenu that reads this context starts its own scope.
  "Breadcrumb/BreadcrumbItem": "child scopes itself",
  "Breadcrumb/BreadcrumbMenu": "child scopes itself",
  // MultiSelect passes its own id to the field it renders.
  "MultiSelect/MultiSelect": "passes its id",
  // Pass their own id to the Chart they render.
  "viz/Histogram/Histogram": "passes its id",
  "viz/ParetoChart/ParetoChart": "passes its id",
  "viz/ScatterChart/ScatterChart": "passes its id",
  "viz/WaterfallChart/WaterfallChart": "passes its id",
  // Toasts are pushed in the browser, never rendered on the server.
  "Notification/NotificationQueue": "browser only",
  // Only hides the queue's own context from the page inside it.
  "Notification/NotificationQueueContent": "holds the page of the consumer",
  // Re-provides the header's Tabs context; panels take the claimed tab's id.
  "PageHeader/PageHeaderBody": "ids come from Tabs",
};

const CONSTANT = /^[A-Z][A-Z0-9_]*$/;
const FILE = /\.\.\/\.\.\/src\/(.+)\.svelte$/;

/**
 * The context keys a component passes to `setContext` or `getContext`: a
 * constant such as `TABS`, or a string such as `"carbon:tabs"`, kept quoted
 * so it can't equal a constant's name.
 */
const contextKeys = ({ calls }: ComponentSource, callee: string) =>
  new Set(
    (calls.get(callee) ?? []).flatMap(({ arguments: [key] }) => {
      if (key?.type === "Identifier" && CONSTANT.test(key.name)) {
        return [key.name];
      }
      if (
        key?.type === "Literal" &&
        typeof key.value === "string" &&
        key.value.startsWith("carbon:")
      ) {
        return [JSON.stringify(key.value)];
      }
      return [];
    }),
  );

const files = Object.entries(sources).map(([path, source]) => {
  const component = parseComponent(source);
  return {
    name: path.replace(FILE, "$1"),
    sets: contextKeys(component, "setContext"),
    gets: contextKeys(component, "getContext"),
    usesId: component.calls.has("useId"),
    scoped: component.calls.has("createIdScope"),
  };
});

const parents = files.filter(({ sets }) => sets.size > 0);

describe("a parent whose children draw ids", () => {
  it.each(parents)("$name starts an id scope or is exempt", (parent) => {
    const children = files
      .filter(
        (file) =>
          file !== parent &&
          file.usesId &&
          [...parent.sets].some((key) => file.gets.has(key)),
      )
      .map((file) => file.name);
    if (children.length === 0 || parent.name in EXEMPT) return;
    expect(
      parent.scoped,
      `${parent.name} provides context to ${children.join(", ")}, which call useId`,
    ).toBe(true);
  });

  it.each(Object.keys(EXEMPT))("%s is still a parent", (name) => {
    expect(parents.some((file) => file.name === name)).toBe(true);
  });
});
