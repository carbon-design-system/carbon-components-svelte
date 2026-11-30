import {
  type ComponentSource,
  parseComponent,
} from "../utils/component-source";
import { cases, exempt } from "./cases";
import type { Exemptions, FieldCase } from "./contract";

const sources = import.meta.glob<string>("../../src/**/*.svelte", {
  query: "?raw",
  import: "default",
  eager: true,
});

const name = (path: string) => path.replace(/^.*\/|\.svelte$/g, "");

const components = Object.entries(sources).map(([path, source]) => ({
  name: name(path),
  ...parseComponent(source),
}));

/** Components that `test` holds for, by file name. */
const matching = (test: (component: ComponentSource) => boolean) =>
  components
    .filter(test)
    .map((component) => component.name)
    .sort();

const skeletonOwners = Object.keys(sources)
  .map(name)
  .filter((file) => /^Fluid\w+Skeleton$/.test(file))
  .map((file) => file.replace(/^Fluid|Skeleton$/g, ""))
  .sort();

const contracts: [keyof Exemptions, keyof FieldCase, string[]][] = [
  ["fluid", "fluid", matching(({ props }) => props.has("fluid"))],
  ["state", "state", matching(({ props }) => props.has("warnText"))],
  [
    "reset",
    "reset",
    matching(
      ({ actions }) =>
        actions.has("formReset") || actions.has("attachFormReset"),
    ),
  ],
  [
    "selectOnFocus",
    "selectOnFocus",
    matching(({ props }) => props.has("selectTextOnFocus")),
  ],
  ["fluidSkeleton", "fluidSkeleton", skeletonOwners],
];

describe.each(contracts)("%s coverage", (contract, key, candidates) => {
  const covered = new Set(cases.filter((c) => c[key]).map((c) => c.name));

  it.each(candidates)("%s has a case or an exemption", (component) => {
    expect(covered.has(component) || component in exempt[contract]).toBe(true);
  });

  it("only exempts components that need it", () => {
    const stale = Object.keys(exempt[contract]).filter(
      (component) => !candidates.includes(component) || covered.has(component),
    );
    expect(stale).toEqual([]);
  });
});
