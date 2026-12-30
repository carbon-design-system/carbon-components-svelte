// @vitest-environment node
import { parseRules } from "crassus";
import { createTheme } from "../../src/Theme/create-theme.js";
import { onColor } from "../../src/viz/utils/tokens.js";
import { compileEntry, resolveTokens } from "./compile";
import { contrast, THEMES, themeTokens } from "./helpers";

const PREFIX = "--cds-viz-";

/** `--cds-viz-*` declarations of the unconditional rules for `selector`. */
function vizTokens(css: string, selector: string) {
  const decls = parseRules(css)
    .filter((rule) => rule.selector === selector && rule.context === "")
    .flatMap((rule) => [...rule.decls]);
  return new Map(
    decls
      .filter(([prop]) => prop.startsWith(PREFIX))
      .map(([prop, value]) => [prop, value.toString()]),
  );
}

// Machado, Oliveira and Fernandes 2009 at full strength, on linear sRGB.
const SIGHT = {
  normal: [1, 0, 0, 0, 1, 0, 0, 0, 1],
  protanopia: [
    0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882,
    -0.048116, 1.051998,
  ],
  deuteranopia: [
    0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182,
    0.04294, 0.968881,
  ],
  tritanopia: [
    1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733,
    0.691367, 0.3039,
  ],
};

/** OKLab x 100 of a hex color as seen through `matrix`. */
function seen(hex: string, matrix: number[]) {
  const linear = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const [r, g, b] = [0, 3, 6].map((row) =>
    Math.min(
      1,
      Math.max(
        0,
        linear.reduce((sum, c, i) => sum + c * matrix[row + i], 0),
      ),
    ),
  );
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ].map((v) => v * 100);
}

/** Distance of the two closest colors, for the sight that tells them apart worst. */
function closestPair(colors: string[]) {
  let min = Number.POSITIVE_INFINITY;
  for (const matrix of Object.values(SIGHT)) {
    const points = colors.map((color) => seen(color, matrix));
    for (const [i, a] of points.entries())
      for (const b of points.slice(i + 1))
        min = Math.min(min, Math.hypot(...a.map((v, k) => v - b[k])));
  }
  return min;
}

describe("viz stylesheets", () => {
  it("keeps the viz tokens and rules out of all.css", async () => {
    const css = await compileEntry("all.scss");
    expect(css).not.toContain(PREFIX);
    expect(css).not.toContain(".bx--viz-");
  }, 30_000);

  it("gives each theme zone the tokens of a page in its theme", async () => {
    const css = await compileEntry("viz.scss");
    for (const theme of THEMES) {
      const page = new Map([
        ...vizTokens(css, ":root"),
        ...vizTokens(css, `:root[theme=${theme}]`),
      ]);
      expect(
        Object.fromEntries(vizTokens(css, `.bx--${theme}`)),
        theme,
      ).toEqual(Object.fromEntries(page));
    }
  }, 30_000);

  it("viz-<theme>.css declares what viz.css does for its theme", async () => {
    const css = await compileEntry("viz.scss");
    const sheets = await Promise.all(
      THEMES.map((theme) => compileEntry(`viz-${theme}.scss`)),
    );
    for (const [i, theme] of THEMES.entries()) {
      expect(Object.fromEntries(vizTokens(sheets[i], ":root")), theme).toEqual(
        Object.fromEntries(vizTokens(css, `.bx--${theme}`)),
      );
    }
  }, 30_000);

  // An alias resolves where viz.css declares it, above a zone themed with
  // `createTheme`.
  // It's a bright green or red in many high contrast themes.
  it("keeps GrayText for what is disabled", async () => {
    const css = await compileEntry("viz.scss");
    const gray = parseRules(css)
      .filter((rule) =>
        [...rule.decls].some(([, value]) => /graytext/i.test(`${value}`)),
      )
      .map((rule) => rule.selector);

    expect(gray).not.toEqual([]);
    expect(gray.filter((name) => !name.includes("disabled"))).toEqual([]);
  });

  it("createTheme().css() repeats each alias of a theme token", async () => {
    const aliases = [
      ...vizTokens(await compileEntry("viz.scss"), ":root"),
    ].filter(([, value]) => value.startsWith("var("));
    expect(aliases.length).toBeGreaterThan(0);

    const tokens = Object.fromEntries(
      aliases.map(([, value]) => [value.slice("var(--cds-".length, -1), "red"]),
    );
    const css = createTheme({ brand: "#198038", tokens }).css(".brand-zone");
    expect(vizTokens(css, ".brand-zone")).toEqual(new Map(aliases));
  }, 30_000);

  it.each(["white", "g100"])(
    "keeps the first distinct colors apart without a cone in %s",
    async (theme) => {
      const tokens = vizTokens(await compileEntry("viz.scss"), `.bx--${theme}`);
      const family = (name: string) =>
        [...tokens]
          .filter(([prop]) => prop.startsWith(`${PREFIX}${name}-`))
          .map(([, value]) => value);
      const distinct = family("distinct");

      expect([...distinct].sort()).toEqual(family("cat").sort());
      // Under 10 is hard to tell apart.
      expect(closestPair(distinct.slice(0, 5))).toBeGreaterThan(15);
      expect(closestPair(distinct.slice(0, 6))).toBeGreaterThan(10);
      expect(closestPair(family("group-4-1"))).toBeLessThan(10);
    },
    30_000,
  );

  it.each(THEMES)(
    "text on every color has 4.5:1 or better in %s",
    async (theme) => {
      const core = (await themeTokens()).themes[theme];
      const declared = vizTokens(
        await compileEntry("viz.scss"),
        `.bx--${theme}`,
      );
      const tokens = new Map([...Object.entries(core), ...declared]);
      const colors = [...declared.keys()]
        .map((name) => name.slice(PREFIX.length))
        .filter((name) => !name.startsWith("on-"));
      expect(colors).toHaveLength(14 + 14 + 51 + 4 * 11 + 2 * 17 + 7);

      const failing = colors.flatMap((name) => {
        const text = onColor(`var(${PREFIX}${name})`) ?? "";
        const ratio = contrast(
          resolveTokens(`var(${PREFIX}${name})`, tokens),
          resolveTokens(text, tokens),
        );
        return ratio < 4.5 ? [`${name}: ${ratio.toFixed(2)}`] : [];
      });
      expect(failing).toEqual([]);
    },
    30_000,
  );

  it.each(THEMES)(
    "the muted color is quieter than neutral and has 3:1 or better in %s",
    async (theme) => {
      const core = (await themeTokens()).themes[theme];
      const declared = vizTokens(
        await compileEntry("viz.scss"),
        `.bx--${theme}`,
      );
      const tokens = new Map([...Object.entries(core), ...declared]);
      const ratio = (color: string, surface: string) =>
        contrast(
          resolveTokens(`var(${PREFIX}${color})`, tokens),
          resolveTokens(`var(--cds-${surface})`, tokens),
        );

      for (const surface of ["background", "layer"]) {
        const muted = ratio("muted", surface);
        expect(muted, surface).toBeGreaterThanOrEqual(3);
        expect(muted, surface).toBeLessThan(ratio("neutral", surface));
      }
    },
    30_000,
  );
});
