// @vitest-environment node
import {
  stripDocComments,
  stripSvelteDocComments,
} from "../../scripts/lib/doc-comments";

describe("stripDocComments", () => {
  test("removes doc comments along with the lines they own", () => {
    expect(
      stripDocComments(
        "/**\n * Size.\n * @type {'sm' | 'lg'}\n */\nexport let size = 'sm';\n",
      ),
    ).toBe("export let size = 'sm';\n");
  });

  test("removes inline doc comments such as type casts", () => {
    expect(stripDocComments("let a = /** @type {X} */ (b);")).toBe(
      "let a =  (b);",
    );
  });

  test("keeps code that shares a line with a doc comment", () => {
    expect(stripDocComments("/** x */ export let a;\n")).toBe(
      " export let a;\n",
    );
    expect(stripDocComments("foo(); /** x */\n")).toBe("foo(); \n");
  });

  test("keeps plain block, legal and line comments", () => {
    const code =
      "/* keep */\nconst a = /* @__PURE__ */ f();\n/*! legal */\n// line\n";
    expect(stripDocComments(code)).toBe(code);
  });

  test("leaves `/**` inside strings, templates and regexes alone", () => {
    const code =
      'const a = "src/**/*.js";\nconst b = `/** keep */`;\nconst c = /[/**]/;\n';
    expect(stripDocComments(code)).toBe(code);
  });

  test("keeps a line break where a multi-line comment separated tokens", () => {
    expect(stripDocComments("() => {\n  return /**\n*/ value;\n};")).toBe(
      "() => {\n  return \n value;\n};",
    );
  });
});

describe("stripSvelteDocComments", () => {
  test("strips script blocks, not markup text", () => {
    const markup =
      "<!-- svelte-ignore a11y-click-events-have-key-events -->\n<p>/** not code */</p>\n";
    expect(
      stripSvelteDocComments(
        `<script context="module">\n  /** @typedef {string} Id */\n</script>\n\n<script>\n  /** Label. */\n  export let label = "";\n</script>\n\n${markup}`,
      ),
    ).toBe(
      `<script context="module">\n</script>\n\n<script>\n  export let label = "";\n</script>\n\n${markup}`,
    );
  });

  test("strips doc comments in markup expressions, keeping HTML and CSS comments", () => {
    expect(
      stripSvelteDocComments(
        "<div title={/** @type {string} */ (label)}></div>\n<!-- /** html */ -->\n<style>/** css */ div {}</style>\n",
      ),
    ).toBe(
      "<div title={ (label)}></div>\n<!-- /** html */ -->\n<style>/** css */ div {}</style>\n",
    );
  });
});
