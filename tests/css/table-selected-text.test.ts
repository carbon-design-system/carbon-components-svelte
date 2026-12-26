// @vitest-environment node
import { contrast, THEMES, themeTokens } from "./helpers";

const TOKENS = [
  "--cds-link-primary",
  "--cds-link-secondary",
  "--cds-text-error",
  "--ccs-text-success",
];

describe("colored text in a selected row", () => {
  it.each(["selected", "highlighted-row"])(
    "passes AA on the fill of a %s row, at rest and hovered",
    async (state) => {
      const { rules, themes } = await themeTokens();
      const row = `.bx--data-table--${state}`;
      const repointed = rules.filter((r) =>
        r.selector.split(/,\s*/).includes(row),
      );
      for (const theme of THEMES) {
        const tokens = themes[theme];
        for (const token of TOKENS) {
          const value = repointed
            .map((r) => r.decls.get(token))
            .find((v) => v !== undefined);
          const color = tokens[value?.match(/^var\((--[\w-]+)/)?.[1] ?? token];
          for (const fill of ["layer-selected-01", "layer-selected-hover-01"])
            expect(
              contrast(color, tokens[`--cds-${fill}`]),
              `${token} on ${fill} in ${theme}`,
            ).toBeGreaterThanOrEqual(4.5);
        }
      }
    },
    30_000,
  );
});
