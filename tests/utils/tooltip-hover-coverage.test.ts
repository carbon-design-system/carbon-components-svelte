// @vitest-environment node

const read = (files: Record<string, string>) =>
  Object.entries(files).map(([path, source]) => ({
    name: path.replace(/^.*\/|\.svelte$/g, ""),
    source,
  }));

const components = read(
  import.meta.glob<string>("../../src/**/*.svelte", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
);
const tests = read(
  import.meta.glob<string>("../**/*.test.ts", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
);

/** Components that keep hover and focus state for a tooltip of their own. */
const candidates = components
  .filter(({ source }) =>
    /\bcreate(TooltipHandoff|AnchoredTooltip)\(/.test(source),
  )
  .map(({ name }) => name)
  .sort();

/** `<Component>.*.test.ts` files that run the shared suite. */
const covered = new Set(
  tests
    .filter(({ source }) => /^\s*describeTooltipHover\(/m.test(source))
    .map(({ name }) => name.split(".")[0]),
);

const exempt: Record<string, string> = {
  AnchoredTooltip: "createAnchoredTooltip's own tests cover it",
  Tooltip: "a click opens it, and it holds focusable content",
  TooltipDefinition: "leaving closes it whether or not it has focus",
  TreeViewNameTooltip: "one tooltip follows the tree's rows",
};

it.each(candidates)(
  "%s runs describeTooltipHover or has an exemption",
  (candidate) => {
    expect(covered.has(candidate) || candidate in exempt).toBe(true);
  },
);

it("only exempts components that need it", () => {
  expect(candidates).toContain("Button");
  const stale = Object.keys(exempt).filter(
    (name) => !candidates.includes(name) || covered.has(name),
  );
  expect(stale).toEqual([]);
});
