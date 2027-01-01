// @vitest-environment node
import { compileRules } from "./compile";

// A `[dir="rtl"]` twin matches any RTL ancestor, so it also matches inside
// a `dir="ltr"` region in an RTL page. Each value in a twin reads the
// nearest `dir` through `ccs-dir()` (`--ccs-ltr`) or `--ccs-mirror-rtl`.
// A plain value keeps that region on its RTL side while its logical
// padding follows LTR, which put PasswordInput's toggle over its text.
const NEAREST_DIR = /var\(--ccs-(ltr|mirror-rtl),/;

// Twins whose value is the same in both directions.
const SAME_BOTH_WAYS = new Set([
  "[dir=rtl] .bx--snippet--multi.bx--snippet--no-copy>.bx--snippet-container pre padding-left",
  "[dir=rtl] .bx--snippet--multi.bx--snippet--has-header>.bx--snippet-container pre padding-left",
  "[dir=rtl] .bx--snippet--multi.bx--snippet--lines>.bx--snippet-container>.bx--code-lines padding-left",
  // A number runs left to right in an LTR region too (#5740).
  "[dir=rtl] .bx--number input[type=number] direction",
  // An address does too, as its dots and slash have no direction.
  "[dir=rtl] .bx--cidr-input .bx--text-input direction",
  // Pagination's page number puts back the padding and alignment the
  // number rule above changes.
  "[dir=rtl] .bx--pagination .bx--pagination__page-number-input .bx--number input[type=number] padding-inline",
  "[dir=rtl] .bx--pagination .bx--pagination__page-number-input .bx--number input[type=number] text-align",
  "[dir=rtl] .bx--number input[type=text] direction",
  // The text's own letters set its direction, not the page.
  "[dir=rtl] .bx--list-box__label:not(.bx--list-box__label--rtl) text-align",
  "[dir=rtl] .bx--list-box__label:not(.bx--list-box__label--rtl) unicode-bidi",
  "[dir=rtl] .bx--list-box__menu-item[data-ltr-text]>.bx--list-box__menu-item__option text-align",
  "[dir=rtl] .bx--list-box__menu-item[data-ltr-text]>.bx--list-box__menu-item__option unicode-bidi",
  "[dir=rtl] .bx--list-box__menu-item [data-ltr-text] text-align",
  "[dir=rtl] .bx--list-box__menu-item [data-ltr-text] unicode-bidi",
  "[dir=rtl] .bx--list-box__menu--wrap-options [data-ltr-text]>.bx--checkbox-label-text text-align",
  "[dir=rtl] .bx--list-box__menu--wrap-options [data-ltr-text]>.bx--checkbox-label-text unicode-bidi",
  // The nearest `dir`, as inherited.
  "[dir=rtl] .bx--multi-select__name--rtl direction",
]);

describe("[dir=rtl] twins", () => {
  it("read the nearest dir", async () => {
    const decls = (await compileRules("all.scss"))
      .filter((rule) => /\[dir=rtl\][\s>+~]/.test(rule.selector))
      .flatMap((rule) =>
        [...rule.decls].map(([property, value]) => ({
          name: `${rule.selector} ${property}`,
          value,
        })),
      );

    // Offsets are logical (`ccs-inset-inline`); the twins left mirror
    // transforms, shadows and the rest that have no logical form.
    expect(decls.length).toBeGreaterThan(80);
    expect(
      decls
        .filter(({ value }) => !NEAREST_DIR.test(value))
        .filter(({ name }) => !SAME_BOTH_WAYS.has(name))
        .map(({ name, value }) => `${name}: ${value}`),
    ).toEqual([]);
  }, 30_000);
});

// `ccs-dir()` expands to `var(--ccs-rtl, $ltr) var(--ccs-ltr, $rtl)`. Only
// a `[dir]` element sets those switches, so on a page with no `dir` both
// fall back, and a base rule gets both values at once. Two transforms
// cancel: that held every checked Toggle handle at the start (#5190).
const DIR_SWITCH = /var\(--ccs-(rtl|ltr)\b/;
const RTL_QUALIFIER = /\[dir=rtl\]|:dir\(rtl\)/;

describe("ccs-dir()", () => {
  it("only appears in a [dir=rtl] twin", async () => {
    const rules = (await compileRules("all.scss")).filter((rule) =>
      [...rule.decls.values()].some((value) => DIR_SWITCH.test(value)),
    );

    expect(rules.length).toBeGreaterThan(40);
    expect(
      rules
        .filter(
          (rule) =>
            !RTL_QUALIFIER.test(rule.selector.replace(/:not\([^)]*\)/g, "")),
        )
        .flatMap((rule) =>
          [...rule.decls]
            .filter(([, value]) => DIR_SWITCH.test(value))
            .map(
              ([property, value]) => `${rule.selector} ${property}: ${value}`,
            ),
        ),
    ).toEqual([]);
  }, 30_000);
});
