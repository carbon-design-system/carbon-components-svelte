// @vitest-environment node
import {
  stripComments,
  strippedDifference,
  stripSvelteComments,
} from "../../scripts/lib/strip-comments";

describe("stripComments", () => {
  test("removes doc comments along with the lines they own", () => {
    expect(
      stripComments(
        "/**\n * Size.\n * @type {'sm' | 'lg'}\n */\nexport let size = 'sm';\n",
      ),
    ).toBe("export let size = 'sm';\n");
  });

  test("removes inline doc comments such as type casts", () => {
    expect(stripComments("let a = /** @type {X} */ (b);")).toBe(
      "let a =  (b);",
    );
  });

  test("keeps code that shares a line with a comment", () => {
    expect(stripComments("/** x */ export let a;\n")).toBe(" export let a;\n");
    expect(stripComments("foo(); /** x */\n")).toBe("foo();\n");
    expect(stripComments("foo(); // note\nbar();\n")).toBe("foo();\nbar();\n");
  });

  test("removes the lines that line comments own", () => {
    expect(
      stripComments("// one\nfoo();\n  // two\n  // three\nbar();\n"),
    ).toBe("foo();\nbar();\n");
  });

  test("removes a line that holds only removed comments", () => {
    expect(stripComments("/** a */ // b\nfoo();\n")).toBe("foo();\n");
  });

  test("keeps plain block comments", () => {
    const code = "/* keep */\nconst a = /* : */ 1;\n/**/\n";
    expect(stripComments(code)).toBe(code);
  });

  test.each([
    "// @ts-check",
    "// @ts-expect-error: reason",
    "/** @ts-ignore */",
    '/// <reference types="svelte" />',
    "// svelte-ignore a11y_click_events_have_key_events",
    "/* svelte-ignore state_referenced_locally */",
    "/*! legal */",
    "//! legal",
    "/** @license MIT */",
    "/** @preserve */",
    "/* @__PURE__ */",
    "/** #__PURE__ */",
    "// __PURE__",
    "/** @__NO_SIDE_EFFECTS__ */",
    "/* webpackIgnore: true */",
    "/* @vite-ignore */",
    "//# sourceMappingURL=a.js.map",
  ])("keeps the directive %s", (comment) => {
    const code = `${comment}\nconst a = 1;\n`;
    expect(stripComments(code)).toBe(code);
  });

  test.each([
    "// eslint-disable-next-line no-await-in-loop -- reason",
    "/* eslint-disable no-await-in-loop */",
    "// prettier-ignore",
  ])("removes the lint comment %s", (comment) => {
    expect(stripComments(`${comment}\nconst a = 1;\n`)).toBe("const a = 1;\n");
  });

  test("keeps directives inline", () => {
    const code =
      "const a = /* @__PURE__ */ f();\nimport(/* webpackIgnore: true */ /* @vite-ignore */ url);\n";
    expect(stripComments(code)).toBe(code);
  });

  test("leaves `//` and `/**` inside strings, templates and regexes alone", () => {
    const code = [
      'const a = "src/**/*.js";',
      'const b = "https://example.com"; ',
      "const c = `/** keep */ // keep`;",
      "const d = /[/**]/;",
      "const e = /[//]/g;",
      "const f = /\\/\\/ x/;",
      "",
    ].join("\n");
    expect(stripComments(code)).toBe(code);
  });

  test("keeps a line break where a multi-line comment separated tokens", () => {
    expect(stripComments("() => {\n  return /**\n*/ value;\n};")).toBe(
      "() => {\n  return \n value;\n};",
    );
  });
});

describe("stripSvelteComments", () => {
  test("strips scripts, not markup text", () => {
    expect(
      stripSvelteComments(
        `<script context="module">\n  /** @typedef {string} Id */\n</script>\n\n<script>\n  // @ts-check\n  /** Label. */\n  export let label = ""; // the label\n  // svelte-ignore non_reactive_update\n  let a = 1;\n</script>\n\n<p>/** text */ // text</p>\n`,
      ),
    ).toBe(
      `<script context="module">\n</script>\n\n<script>\n  // @ts-check\n  export let label = "";\n  // svelte-ignore non_reactive_update\n  let a = 1;\n</script>\n\n<p>/** text */ // text</p>\n`,
    );
  });

  test("strips comments in markup expressions, keeping CSS comments", () => {
    expect(
      stripSvelteComments(
        "<div title={/** @type {string} */ (label)}></div>\n<style>/** css */ div {}</style>\n",
      ),
    ).toBe("<div title={ (label)}></div>\n<style>/** css */ div {}</style>\n");
  });

  test("removes HTML comments, keeping svelte-ignore", () => {
    expect(
      stripSvelteComments(
        "<!-- svelte-ignore a11y_no_static_element_interactions -->\n<span on:click={f}></span>\n<!-- a note -->\n<p>a</p>\n",
      ),
    ).toBe(
      "<!-- svelte-ignore a11y_no_static_element_interactions -->\n<span on:click={f}></span>\n<p>a</p>\n",
    );
  });

  test("removes HTML comments in blocks and special elements", () => {
    expect(
      stripSvelteComments(
        "<svelte:head>\n  <!-- head -->\n  <title>a</title>\n</svelte:head>\n{#if a}\n  <!-- if -->\n  <p>a</p>\n{:else}\n  <p>b</p>\n  <!-- else -->\n{/if}\n{#each items as item}\n  <!-- each -->\n  <p>{item}</p>\n{/each}\n",
      ),
    ).toBe(
      "<svelte:head>\n  <title>a</title>\n</svelte:head>\n{#if a}\n  <p>a</p>\n{:else}\n  <p>b</p>\n{/if}\n{#each items as item}\n  <p>{item}</p>\n{/each}\n",
    );
  });

  test("drops the spaces before a trailing HTML comment", () => {
    expect(stripSvelteComments("<p>a</p> <!-- note -->\n<p>b</p>\n")).toBe(
      "<p>a</p>\n<p>b</p>\n",
    );
    expect(stripSvelteComments("<p>a</p> <!-- note -->")).toBe("<p>a</p> ");
  });

  test("leaves an empty comment where removal would change the whitespace", () => {
    // svelte renders two spaces between `<p>` and `<span>`, and only one
    // once the text nodes around the first comment are joined.
    expect(
      stripSvelteComments(
        "<div>\n  <p>a</p>\n  <!-- a note -->\n  <!-- svelte-ignore a11y_no_static_element_interactions -->\n  <span on:click={f}></span>\n</div>\n",
      ),
    ).toBe(
      "<div>\n  <p>a</p>\n  <!---->\n  <!-- svelte-ignore a11y_no_static_element_interactions -->\n  <span on:click={f}></span>\n</div>\n",
    );
    // Joining text around the comment changes what svelte renders.
    expect(stripSvelteComments("<p>a <!-- x --> b</p>\n")).toBe(
      "<p>a <!----> b</p>\n",
    );
    // Inside `<pre>`, whitespace is content.
    expect(stripSvelteComments("<pre>\n  <!-- x -->\n</pre>\n")).toBe(
      "<pre>\n  <!---->\n</pre>\n",
    );
    // A block of only whitespace draws svelte's `block_empty` warning.
    expect(stripSvelteComments("{#if a}\n  <!-- x -->\n{/if}\n")).toBe(
      "{#if a}\n  <!---->\n{/if}\n",
    );
    expect(stripSvelteComments("{#if a}\n  <!-- x -->{/if}\n")).toBe(
      "{#if a}\n  <!---->{/if}\n",
    );
  });
});

describe("strippedDifference", () => {
  const js =
    "// @ts-check\n/** Doc. */\nexport const a = f(); // why\nlet b = /** @type {X} */ (c);\n";
  const svelte =
    "<script>\n  // note\n  export let a = 1;\n</script>\n\n<!-- head -->\n<div>\n  <!-- note -->\n  <p>{a}</p>\n</div>\n<pre>\n  <!-- x -->\n</pre>\n";

  test("passes what stripping leaves", () => {
    expect(strippedDifference(js, stripComments(js))).toBeNull();
    expect(
      strippedDifference(svelte, stripSvelteComments(svelte), "svelte"),
    ).toBeNull();
  });

  test("fails a token dropped or changed next to a comment", () => {
    expect(
      strippedDifference(
        js,
        "// @ts-check\nexport const a = f;\nlet b = (c);\n",
      ),
    ).toBe("root.body[0].declaration.declarations[0].init.type");
    expect(
      strippedDifference(
        js,
        "// @ts-check\nexport const a = f();\nlet c = (c);\n",
      ),
    ).toBe("root.body[1].declarations[0].id.name");
    expect(
      strippedDifference(
        svelte,
        stripSvelteComments(svelte).replace(
          "export let a = 1;",
          "export let a = 2;",
        ),
        "svelte",
      ),
    ).not.toBeNull();
  });

  test("fails a dropped directive", () => {
    expect(
      strippedDifference(js, "export const a = f();\nlet b = (c);\n"),
    ).toBe("comments");
    const ignore =
      "<!-- svelte-ignore a11y_autofocus -->\n<input autofocus />\n";
    expect(strippedDifference(ignore, "<input autofocus />\n", "svelte")).toBe(
      "root.fragment directives",
    );
  });

  test("fails markup text that changes beyond whitespace", () => {
    const code = "<p>a <!-- x --> b</p>\n";
    expect(
      strippedDifference(code, "<p>a <!----> b</p>\n", "svelte"),
    ).toBeNull();
    expect(strippedDifference(code, "<p>a  b</p>\n", "svelte")).not.toBeNull();
    expect(
      strippedDifference(code, "<p>a <!----> c</p>\n", "svelte"),
    ).not.toBeNull();
  });

  test("fails whitespace changes svelte would render", () => {
    // Three whitespace nodes render as two spaces, two as one.
    const code =
      "<div>\n  <p>a</p>\n  <!-- x -->\n  <!-- svelte-ignore a11y_autofocus -->\n  <input autofocus />\n</div>\n";
    expect(
      strippedDifference(code, stripSvelteComments(code), "svelte"),
    ).toBeNull();
    expect(
      strippedDifference(
        code,
        "<div>\n  <p>a</p>\n  <!-- svelte-ignore a11y_autofocus -->\n  <input autofocus />\n</div>\n",
        "svelte",
      ),
    ).not.toBeNull();
    // Inside `<pre>`, whitespace is content.
    expect(
      strippedDifference(
        "<pre>\n  <!-- x -->\n</pre>\n",
        "<pre>\n</pre>\n",
        "svelte",
      ),
    ).not.toBeNull();
    // A block of only whitespace draws svelte's `block_empty` warning.
    expect(
      strippedDifference(
        "{#if a}\n  <!-- x -->\n{/if}\n",
        "{#if a}\n{/if}\n",
        "svelte",
      ),
    ).toBe("root.fragment.nodes[0].consequent empty block");
  });
});
