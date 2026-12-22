// @vitest-environment node
import { createSheetFilter } from "../../docs/scripts/filter-sheet";

function filter(css: string, ...tokens: string[]) {
  return createSheetFilter(css)(tokens);
}

describe("createSheetFilter", () => {
  it("keeps a selector only when every class it needs can render", () => {
    expect(
      filter(".bx--a,.bx--b{x:1}.bx--a .bx--b{x:2}p{x:3}", "bx--a"),
    ).toEqual(".bx--a{x:1}p{x:3}");
  });

  it("keeps the classes a template can make", () => {
    expect(
      filter(
        String.raw`.bx--btn--sm{x:1}.bx--col-lg-4{x:2}.bx--lg\:col{x:3}.bx--btnx{x:4}`,
        "bx--btn--",
        "bx--col-",
        "bx--lg",
      ),
    ).toEqual(String.raw`.bx--btn--sm{x:1}.bx--col-lg-4{x:2}.bx--lg\:col{x:3}`);
  });

  it("doesn't require a class a pseudo-class only tests for", () => {
    const css =
      ".bx--a:not(.bx--b){x:1}.bx--a:has(.bx--b,.bx--c){x:2}.bx--a:is(.bx--b,p){x:3}";
    expect(filter(css, "bx--a")).toEqual(css);
  });

  it("drops an at-rule it empties, and keeps the ones without selectors", () => {
    expect(
      filter(
        '@charset "utf-8";@media print{.bx--b{x:1}}@media screen{.bx--a{x:2}}@keyframes k{from{x:3}to{x:4}}',
        "bx--a",
      ),
    ).toEqual(
      '@charset "utf-8";@media screen{.bx--a{x:2}}@keyframes k{from{x:3}to{x:4}}',
    );
  });

  it("reads past braces and semicolons in strings, urls and comments", () => {
    const css =
      '.bx--a{content:"}{;";background:url(data:image/svg+xml;a{b}c)}.bx--a:after{x:1}';
    expect(filter(`/* } */${css}`, "bx--a")).toEqual(css);
  });
});
