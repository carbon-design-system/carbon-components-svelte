// @vitest-environment node
// @depends-on css/**
import { compileEntry } from "./compile";

// Sass's `rgba($token, 0.5)` on a token that is a custom property
// compiles to `rgba(var(--cds-x), 0.5)`, which isn't valid CSS: the
// browser drops the declaration. Relative color syntax,
// `rgb(from var(--cds-x) r g b / 0.5)`, is the form that works.
const COLOR_FUNCTION_ON_VAR =
  /\b(?:rgba?|hsla?|darken|lighten|mix|transparentize)\(\s*var\(/g;

describe("color functions", () => {
  it.each(["all.scss", "white.scss", "g100.scss", "prose.scss"])(
    "%s applies none to a custom property",
    async (entry) => {
      const css = await compileEntry(entry);
      const found = [...css.matchAll(COLOR_FUNCTION_ON_VAR)].map((match) =>
        css.slice(css.lastIndexOf("{", match.index) + 1, match.index + 60),
      );
      expect(found).toEqual([]);
    },
    30_000,
  );
});
