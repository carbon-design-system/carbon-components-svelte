import type { ComponentSource } from "../utils/component-source";
import {
  componentName,
  parsedComponents,
  sources,
} from "../utils/component-sources";
import { cases, exempt } from "./cases";
import type { Exemptions } from "./contract";

const components = parsedComponents();

/** Components that `test` holds for, by file name. */
const matching = (test: (component: ComponentSource) => boolean) =>
  components
    .filter(test)
    .map((component) => component.name)
    .sort();

const skeletonOwners = Object.keys(sources)
  .map(componentName)
  .filter((file) => /^Fluid\w+Skeleton$/.test(file))
  .map((file) => file.replace(/^Fluid|Skeleton$/g, ""))
  .sort();

const contracts: [keyof Exemptions, string[]][] = [
  ["fluid", matching(({ props }) => props.has("fluid"))],
  ["state", matching(({ props }) => props.has("warnText"))],
  [
    "reset",
    matching(
      ({ actions }) =>
        actions.has("formReset") || actions.has("attachFormReset"),
    ),
  ],
  ["selectOnFocus", matching(({ props }) => props.has("selectTextOnFocus"))],
  ["fluidSkeleton", skeletonOwners],
];

describe.each(contracts)("%s coverage", (contract, candidates) => {
  const covered = new Set(cases.filter((c) => c[contract]).map((c) => c.name));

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
