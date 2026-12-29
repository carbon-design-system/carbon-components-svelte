// @vitest-environment node
/* eslint-disable no-template-curly-in-string -- the strings are source code to tokenize */
import { highlight, tokenize } from "../../src/syntax/tokenize.js";

/** `type:text` for the named tokens, in order. */
const types = (code: string, lang = "svelte") =>
  (tokenize(code, lang) ?? [])
    .filter((token) => token.type)
    .map((token) => `${token.type}:${token.text}`);

/** The token texts joined back together, which must equal the source. */
const rejoined = (code: string, lang: string) =>
  (tokenize(code, lang) ?? []).map((token) => token.text).join("");

describe("tokenize", () => {
  test("classifies script tokens by Carbon's syntax token names", () => {
    expect(
      types(
        'import { a } from "x";\nconst n = 1; // c\nif (b) f(/x/g, this.p);',
        "js",
      ),
    ).toEqual([
      "module-keyword:import",
      "brace:{",
      "local:a",
      "brace:}",
      "module-keyword:from",
      'special-string:"x"',
      "punctuation:;",
      "definition-keyword:const",
      "definition:n",
      "operator:=",
      "number:1",
      "punctuation:;",
      "comment:// c",
      "control-keyword:if",
      "paren:(",
      "paren:)",
      "function:f",
      "paren:(",
      "regexp:/x/g",
      "punctuation:,",
      "self:this",
      "punctuation:.",
      "property-name:p",
      "paren:)",
      "punctuation:;",
    ]);
  });

  test("tokenizes Svelte markup, expressions, and the script and style inside", () => {
    expect(
      types(
        "<script>let a;</script><B on:click={() => a++}>{#if a}x{/if}</B><style>p { color: #fff }</style>",
        "svelte",
      ),
    ).toEqual([
      "angle-bracket:<",
      "tag-name:script",
      "angle-bracket:>",
      "definition-keyword:let",
      "definition:a",
      "punctuation:;",
      "angle-bracket:</",
      "tag-name:script",
      "angle-bracket:>",
      "angle-bracket:<",
      "tag-name:B",
      "keyword:on",
      "punctuation::",
      "attribute-name:click",
      "operator:=",
      "brace:{",
      "paren:(",
      "paren:)",
      "operator:=>",
      "operator:++",
      "brace:}",
      "angle-bracket:>",
      "brace:{",
      "control-keyword:#if",
      "brace:}",
      "brace:{",
      "control-keyword:/if",
      "brace:}",
      "angle-bracket:</",
      "tag-name:B",
      "angle-bracket:>",
      "angle-bracket:<",
      "tag-name:style",
      "angle-bracket:>",
      "tag-name:p",
      "brace:{",
      "property-name:color",
      "punctuation::",
      "color:#fff",
      "brace:}",
      "angle-bracket:</",
      "tag-name:style",
      "angle-bracket:>",
    ]);
  });

  test("tokenizes CSS, JSON, shell, and diffs", () => {
    expect(types("a { margin: 1.5rem }", "css")).toEqual([
      "tag-name:a",
      "brace:{",
      "property-name:margin",
      "punctuation::",
      "number:1.5",
      "unit:rem",
      "brace:}",
    ]);
    expect(types('{"a": [1, true, null]}', "json")).toContain(
      'property-name:"a"',
    );
    expect(types("bun add -d pkg # dev", "sh")).toEqual([
      "function:bun",
      "attribute-name:-d",
      "comment:# dev",
    ]);
    expect(types("-old\n+new", "diff")).toEqual([
      "deleted:-old\n",
      "inserted:+new",
    ]);
  });

  test.each(["http://x.com/a.png", "//cdn.example/a.png"])(
    "keeps the slashes of an unquoted SCSS url(%s) out of comments",
    (url) => {
      expect(
        types(`a { background: url(${url}); b: 1 }\n.c { d: 2 }`, "scss"),
      ).toContain("class-name:.c");
    },
  );

  test("reads JSON exponents as part of the number", () => {
    expect(
      types("[2.5e3, 1E+5, -1e-2]", "json").filter((t) =>
        t.startsWith("number"),
      ),
    ).toEqual(["number:2.5e3", "number:1E+5", "number:-1e-2"]);
  });

  test.each(["SCRIPT", "Script"])(
    "ends a <%s> body at its closing tag",
    (tag) => {
      expect(types(`<${tag}>let a</${tag}><p>x</p>`, "html").slice(-3)).toEqual(
        ["angle-bracket:</", "tag-name:p", "angle-bracket:>"],
      );
    },
  );

  test.each([
    ["sh", "echo a#b # c", ["function:echo", "comment:# c"]],
    [
      "js",
      "#!/usr/bin/env node\nx / 2 / 3",
      ["comment:#!/usr/bin/env node", "operator:/", "number:2", "operator:/"],
    ],
  ])("starts a %s comment only where it is one", (lang, code, expected) => {
    expect(types(code, lang).slice(0, expected.length)).toEqual(expected);
  });

  test.each(["json", "jsonc"])("reads comments in %s", (lang) => {
    expect(types('{ // "q"\n  "a": 1 /* b */ }', lang)).toEqual([
      "brace:{",
      'comment:// "q"',
      'property-name:"a"',
      "punctuation::",
      "number:1",
      "comment:/* b */",
      "brace:}",
    ]);
  });

  test.each(["café", "π", "日本"])("reads %s as one identifier", (name) => {
    expect(types(`const ${name} = 1`, "js").slice(0, 2)).toEqual([
      "definition-keyword:const",
      `definition:${name}`,
    ]);
  });

  test("reads expressions inside quoted attribute values as script", () => {
    expect(types('<B on:click="{() => log("x")}" />', "svelte")).toEqual([
      "angle-bracket:<",
      "tag-name:B",
      "keyword:on",
      "punctuation::",
      "attribute-name:click",
      "operator:=",
      'attribute-value:"',
      "brace:{",
      "paren:(",
      "paren:)",
      "operator:=>",
      "function:log",
      "paren:(",
      'string:"x"',
      "paren:)",
      "brace:}",
      'attribute-value:"',
      "angle-bracket:/>",
    ]);
  });

  test("colors TypeScript's built-in types in type positions", () => {
    expect(types("function f(role: string): Promise<void> {}", "ts")).toContain(
      "type-name:string",
    );
    expect(types("let n: number | undefined;", "ts")).toContain(
      "type-name:number",
    );
    expect(types("const o = { number };", "js")).not.toContain(
      "type-name:number",
    );
  });

  test("keeps every character, so offsets map back to the source", () => {
    const code = '<A b="c" {d}>{#each e as f}{f}{/each}</A>\n<!-- g -->';
    expect(rejoined(code, "svelte")).toBe(code);
  });

  test.each([
    ["javascript", "js", "const a = 1; // c"],
    ["mjs", "js", "const a = 1; // c"],
    ["cjs", "js", "const a = 1; // c"],
    ["jsx", "js", "const a = 1; // c"],
    ["JS", "js", "const a = 1; // c"],
    ["typescript", "ts", "let n: number = 1;"],
    ["tsx", "ts", "let n: number = 1;"],
    ["xml", "html", '<p class="a">x</p>'],
    ["svg", "html", '<p class="a">x</p>'],
    ["HTML", "html", '<p class="a">x</p>'],
    ["jsonc", "json", '{"a": 1}'],
    ["shell", "sh", 'echo "a" # c'],
    ["zsh", "sh", 'echo "a" # c'],
    ["bash", "sh", 'echo "a" # c'],
  ])("reads the language alias %s like %s", (alias, canonical, code) => {
    const expected = tokenize(code, canonical);
    expect(expected?.some((token) => token.type)).toBe(true);
    expect(tokenize(code, alias)).toEqual(expected);
  });

  test.each(["cobol", "constructor", "__proto__"])(
    "returns undefined for the unknown language %s",
    (lang) => {
      expect(tokenize("x", lang)).toBeUndefined();
      expect(highlight("x", lang)).toBeUndefined();
    },
  );

  test("renders spans with escaped text", () => {
    expect(highlight("a < {b}", "js")).toBe(
      'a <span class="tok-operator">&lt;</span> <span class="tok-brace">&#123;</span>b<span class="tok-brace">&#125;</span>',
    );
  });

  test("escapes ampersands, angle brackets, and quotes in every kind of text", () => {
    // `&` and `>` are plain operator tokens, the quote is inside a string, and
    // `&amp;` is inside a comment, so each escape runs on a different token.
    expect(highlight("a & b > c", "js")).toBe(
      'a <span class="tok-operator">&amp;</span> b <span class="tok-operator">&gt;</span> c',
    );
    expect(highlight("'\"' // &amp; <b>", "js")).toBe(
      `<span class="tok-string">'&quot;'</span> <span class="tok-comment">// &amp;amp; &lt;b&gt;</span>`,
    );
    expect(highlight('<p title="&">', "html")).toBe(
      '<span class="tok-angle-bracket">&lt;</span><span class="tok-tag-name">p</span> <span class="tok-attribute-name">title</span><span class="tok-operator">=</span><span class="tok-attribute-value">&quot;&amp;&quot;</span><span class="tok-angle-bracket">&gt;</span>',
    );
  });
});

describe("tokenize: keys, specifiers, and nesting", () => {
  test("colors object and type literal keys, not parameters or labels", () => {
    const tokens = types(
      "const o = { id: 1, default: 2, n: { a: b ? c : d } };\nfunction f(role: string) {}\ninterface P { a: string; b?: number }",
      "ts",
    );
    expect(tokens).toEqual(
      expect.arrayContaining([
        "property-name:id",
        "property-name:default",
        "property-name:n",
        "property-name:a",
        "property-name:b",
      ]),
    );
    expect(tokens).not.toContain("property-name:role");
    expect(tokens).not.toContain("property-name:c");
  });

  test("keeps switch cases and block labels as code, not keys", () => {
    const tokens = types(
      "switch (x) { case 1: break; default: y; }\nif (a) { b: 1 }\nconst h = () => ({ k: 1 });",
      "js",
    );
    expect(tokens).toContain("control-keyword:default");
    expect(tokens).not.toContain("property-name:b");
    expect(tokens).toContain("property-name:k");
  });

  test("marks module specifiers as special strings", () => {
    expect(
      types(
        'import { A } from "pkg";\nimport "./app.css";\nconst s = "x";',
        "js",
      ),
    ).toEqual(
      expect.arrayContaining([
        'special-string:"pkg"',
        'special-string:"./app.css"',
        'string:"x"',
      ]),
    );
  });

  test("marks import bindings as locals and components as types", () => {
    expect(
      types(
        'import Default, { a as b, type C } from "m";\nimport type { D } from "n";\nimport * as e from "o";\nimport type from "p";',
        "ts",
      ),
    ).toEqual([
      "module-keyword:import",
      "type-name:Default",
      "punctuation:,",
      "brace:{",
      "local:a",
      "keyword:as",
      "local:b",
      "punctuation:,",
      "definition-keyword:type",
      "type-name:C",
      "brace:}",
      "module-keyword:from",
      'special-string:"m"',
      "punctuation:;",
      "module-keyword:import",
      "definition-keyword:type",
      "brace:{",
      "type-name:D",
      "brace:}",
      "module-keyword:from",
      'special-string:"n"',
      "punctuation:;",
      "module-keyword:import",
      "operator:*",
      "keyword:as",
      "local:e",
      "module-keyword:from",
      'special-string:"o"',
      "punctuation:;",
      "module-keyword:import",
      "local:type",
      "module-keyword:from",
      'special-string:"p"',
      "punctuation:;",
    ]);
  });

  test("marks export default as a module keyword", () => {
    const tokens = types(
      "export default function f() {}\nconst m = import.meta.url;",
      "js",
    );
    expect(tokens.slice(0, 2)).toEqual([
      "module-keyword:export",
      "module-keyword:default",
    ]);
    expect(tokens).toContain("property-name:meta");
  });

  test("reads rules, not declarations, inside an at-rule block", () => {
    expect(
      types(
        "@media (min-width: 1px) { .a:hover { --x: 1px; color: var(--x); } }",
        "css",
      ),
    ).toEqual(
      expect.arrayContaining([
        "class-name:.a",
        "special::hover",
        "property-name:--x",
        "variable-name:--x",
      ]),
    );
  });
});

describe("tokenize: Svelte 4 and 5", () => {
  test("declares the names blocks bind, not their expressions", () => {
    expect(types("{#each items as item, i (item.id)}{/each}")).toEqual(
      expect.arrayContaining(["local:item", "local:i"]),
    );
    expect(types("{#each items as item, i (item.id)}{/each}")).not.toContain(
      "function:i",
    );
    expect(types("{#each rows as { id, cells: [first] }}{/each}")).toEqual(
      expect.arrayContaining([
        "local:id",
        "property-name:cells",
        "local:first",
      ]),
    );
    // Svelte 5: no `as`.
    expect(types("{#each { length: 3 }, i}{/each}")).toContain("local:i");
    expect(types("{#await p then value}{/await}")).toEqual(
      expect.arrayContaining(["control-keyword:then", "local:value"]),
    );
    expect(types("{#await load() catch error}{/await}")).toEqual(
      expect.arrayContaining(["control-keyword:catch", "local:error"]),
    );
    expect(types("{#await p.then(f)}{/await}")).not.toContain(
      "control-keyword:then",
    );
    expect(types("{:then { data }}{:catch e}")).toEqual(
      expect.arrayContaining(["local:data", "local:e"]),
    );
    expect(types("{@const { a, b } = pair}{@const total = a + b}")).toEqual(
      expect.arrayContaining(["local:a", "local:b", "local:total"]),
    );
    expect(types("{#snippet row(item, index = 0)}{/snippet}")).toEqual(
      expect.arrayContaining(["definition:row", "local:item", "local:index"]),
    );
  });

  test("splits directives into keyword, name, and modifiers", () => {
    expect(
      types(
        '<a on:click|preventDefault|once={go} bind:this={el} style:--gap="1px" />',
      ),
    ).toEqual(
      expect.arrayContaining([
        "keyword:on",
        "attribute-name:click",
        "modifier:preventDefault",
        "modifier:once",
        "keyword:bind",
        "attribute-name:this",
        "keyword:style",
        "attribute-name:--gap",
      ]),
    );
    for (const prefix of [
      "class",
      "use",
      "transition",
      "in",
      "out",
      "animate",
      "let",
    ]) {
      expect(types(`<a ${prefix}:x />`), prefix).toContain(`keyword:${prefix}`);
    }
    // Svelte 5 event attributes and `{@attach}` are plain attributes and tags.
    expect(types("<a onclick={go} {@attach tip} />")).toEqual(
      expect.arrayContaining([
        "attribute-name:onclick",
        "control-keyword:@attach",
      ]),
    );
  });

  test("colors runes, $store references, and $: statements in Svelte only", () => {
    const script = `<script>
  let { a = 1, b: renamed, ...rest } = $props();
  let n = $state(0);
  const d = $derived.by(() => n * 2);
  $: doubled = $count * 2;
  $: if (a) console.log($$restProps);
</script>`;
    expect(types(script)).toEqual(
      expect.arrayContaining([
        "definition:a",
        "property-name:b",
        "definition:renamed",
        "definition:rest",
        "keyword:$props",
        "keyword:$state",
        "keyword:$derived",
        "keyword:$:",
        "definition:doubled",
        "special:$count",
        "special:$$restProps",
      ]),
    );
    // Plain JavaScript keeps `$` names as ordinary identifiers.
    const js = types("const $el = $(x);\n$: a = 1;", "js");
    expect(js).toContain("definition:$el");
    expect(
      js.filter((t) => t.startsWith("special:") || t === "keyword:$:"),
    ).toEqual([]);
  });

  test("reads :global() selectors, nested rules, and SCSS in <style>", () => {
    expect(types("<style>\n  :global(.x) .y { color: red }\n</style>")).toEqual(
      expect.arrayContaining([
        "special::global",
        "class-name:.x",
        "class-name:.y",
      ]),
    );
    const scss = `<style lang="scss">
  // comment
  $gap: 1rem;
  .card {
    padding: $gap;
    &:hover .title { color: #{$accent}; }
    @media (min-width: 40rem) { padding: 0; }
  }
</style>`;
    expect(types(scss)).toEqual(
      expect.arrayContaining([
        "comment:// comment",
        "variable-name:$gap",
        "property-name:padding",
        "special::hover",
        "class-name:.title",
        "special:#{$accent}",
        "property-name:min-width",
      ]),
    );
    // Plain CSS nesting, without SCSS.
    expect(types(".a { color: red; .b { margin: 0 } }", "css")).toEqual(
      expect.arrayContaining(["class-name:.b", "property-name:margin"]),
    );
  });

  test("splits character references out of text", () => {
    expect(types("<p>a &amp; b &#123; c</p>")).toEqual(
      expect.arrayContaining(["character:&amp;", "character:&#123;"]),
    );
  });

  test("keeps every character of a full Svelte 4 and 5 component", () => {
    const code = `<script lang="ts" generics="T">
  import { fade } from "svelte/transition";
  let { items = [], children }: { items: T[]; children?: any } = $props();
  let open = $state(false);
  $effect.pre(() => { if (open) console.log(items.length); });
</script>

<svelte:window on:keydown|preventDefault={(e) => e.key === "Escape" && (open = false)} />
<svelte:boundary>
  {#each items as item, i (i)}
    <button class:active={open} transition:fade|local onclick={() => (open = !open)}>
      {i}: {@html String(item)} &nbsp;
    </button>
  {:else}
    {@render children?.()}
  {/each}
</svelte:boundary>

<style lang="scss">
  button { &.active { outline: 1px solid; } }
</style>`;
    expect(rejoined(code, "svelte")).toBe(code);
  });
});

describe("tokenize: precision", () => {
  test("splits template literals into strings, interpolations, and script", () => {
    expect(types("`a ${b + `c ${d}`} e`", "js")).toEqual([
      "string:`a ",
      "special:${",
      "operator:+",
      "string:`c ",
      "special:${",
      "special:}",
      "string:`",
      "special:}",
      "string: e`",
    ]);
    expect(types("html`<p>${x}</p>`", "js")[0]).toBe("function:html");
  });

  test.each([
    ["i++ / 2 / 3", ["operator:++", "operator:/", "number:2", "operator:/"]],
    ["a-- / 2 / 3", ["operator:--", "operator:/", "number:2", "operator:/"]],
    ["`${/x/.test(a)}`", ["string:`", "special:${", "regexp:/x/"]],
    ["a / b / c", ["operator:/", "operator:/"]],
    [
      "(a) / 2 / c",
      ["paren:(", "paren:)", "operator:/", "number:2", "operator:/"],
    ],
    [
      "a[0] / 2 / c",
      [
        "bracket:[",
        "number:0",
        "bracket:]",
        "operator:/",
        "number:2",
        "operator:/",
      ],
    ],
    [
      "1 / 2 / 3",
      ["number:1", "operator:/", "number:2", "operator:/", "number:3"],
    ],
    ["return /x/g", ["control-keyword:return", "regexp:/x/g"]],
    ["typeof /x/", ["keyword:typeof", "regexp:/x/"]],
    ["a ? /x/ : /y/", ["operator:?", "regexp:/x/", "operator::", "regexp:/y/"]],
    ["x = /[/]/.test(s)", ["operator:=", "regexp:/[/]/"]],
  ])("tells division from a regexp in %s", (code, expected) => {
    expect(types(code, "js").slice(0, expected.length)).toEqual(expected);
  });

  test("splits escape sequences out of strings", () => {
    expect(types('"a\\nb\\u00e9\\u{1F600}"', "js")).toEqual([
      'string:"a',
      "escape:\\n",
      "string:b",
      "escape:\\u00e9",
      "escape:\\u{1F600}",
      'string:"',
    ]);
  });

  test("declares parameters, not their types, defaults, or call arguments", () => {
    const tokens = types(
      "function f(a, { b = c }, ...rest) {}\nconst g = (x: Map<string, T>, y = z) => x;\nconst h = w => w;\nlist.map((item) => item);\ntry {} catch (err) {}\nclass A { m(p) {} }\nif (cond) {}\ncall(arg);",
      "ts",
    );
    for (const name of ["a", "b", "rest", "x", "y", "w", "item", "err", "p"]) {
      expect(tokens, name).toContain(`local:${name}`);
    }
    for (const name of ["c", "z", "cond", "arg"]) {
      expect(tokens, name).not.toContain(`local:${name}`);
    }
    expect(tokens).toEqual(
      expect.arrayContaining([
        "type-name:Map",
        "type-name:string",
        "type-name:T",
      ]),
    );
    // Methods with return types and TypeScript parameter properties.
    const members = types(
      "class R { async load(id: string, { retries = 3 }: O = {}): Promise<T> {} constructor(readonly config: C) {} }\nconst v = ok ? f(x) : y;",
      "ts",
    );
    expect(members).toEqual(
      expect.arrayContaining([
        "local:id",
        "local:retries",
        "keyword:readonly",
        "local:config",
      ]),
    );
    expect(members).not.toContain("local:x");
  });

  test("tells a local from a name that a script declares", () => {
    const tokens = types(
      "const { a, b: [c] } = d;\nexport let e = 1;\nfunction f() { const g = 1; let { h } = g; function i() {} }\nfor (const j of c) {}\nif (a) { var k; }",
      "ts",
    );
    const named = (type: string) =>
      tokens.filter((t) => t.startsWith(`${type}:`)).map((t) => t.slice(-1));
    expect(named("definition")).toEqual(["a", "c", "e", "f", "i"]);
    expect(named("local")).toEqual(["g", "h", "j", "k"]);
  });

  test("colors private names, decorators, and TypeScript type keywords", () => {
    expect(
      types(
        "class A extends B { #n = 0; @tracked x; }\ntype U<T> = T extends Array<infer E> ? E : never;\nfunction is(x: unknown): x is string {}",
        "ts",
      ),
    ).toEqual(
      expect.arrayContaining([
        "keyword:extends",
        "type-name:B",
        "property-name:#n",
        "annotation:@tracked",
        "keyword:infer",
        "keyword:is",
        "type-name:string",
      ]),
    );
  });

  test("reads doctypes, attribute selectors, combinators, and !important", () => {
    expect(types("<!doctype html><p>a</p>", "html")[0]).toBe(
      "meta:<!doctype html>",
    );
    expect(
      types("input[type='text'] > .a + b ~ c { color: red !important }", "css"),
    ).toEqual(
      expect.arrayContaining([
        "attribute-name:type",
        "attribute-value:'text'",
        "operator:>",
        "operator:+",
        "operator:~",
        "keyword:!important",
      ]),
    );
  });

  test("marks diff file headers and shell assignments", () => {
    expect(
      types(
        "diff --git a/x b/x\n--- a/x\n+++ b/x\n@@ -1 +1 @@\n-a\n+b",
        "diff",
      ),
    ).toEqual([
      "meta:diff --git a/x b/x\n",
      "meta:--- a/x\n",
      "meta:+++ b/x\n",
      "meta:@@ -1 +1 @@\n",
      "deleted:-a\n",
      "inserted:+b",
    ]);
    expect(
      types("NODE_ENV=production bun run $(git rev-parse HEAD)", "bash"),
    ).toEqual(
      expect.arrayContaining([
        "variable-name:NODE_ENV",
        "function:bun",
        "operator:$(",
        "function:git",
      ]),
    );
  });

  test("finds the header of the next file in a patch without diff lines", () => {
    const patch = [
      "--- a",
      "+++ b",
      "@@ -1,3 +1,2 @@",
      " same",
      "--- a deleted comment",
      "-1",
      "+2",
      "\\ No newline at end of file",
      "--- c",
      "+++ d",
      "@@ -1 +1 @@",
      "-3",
      "+4",
      "-- ",
      "2.43.0",
    ].join("\n");
    expect(types(patch, "diff").map((token) => token.trim())).toEqual([
      "meta:--- a",
      "meta:+++ b",
      "meta:@@ -1,3 +1,2 @@",
      "deleted:--- a deleted comment",
      "deleted:-1",
      "inserted:+2",
      "meta:--- c",
      "meta:+++ d",
      "meta:@@ -1 +1 @@",
      "deleted:-3",
      "inserted:+4",
    ]);
  });

  test("goes on with a shell command after a line break that is escaped", () => {
    const command = [
      "function:docker",
      "attribute-name:--name",
      "attribute-name:-p",
      "operator:&&",
      "function:echo",
      "function:ls",
    ];
    for (const newline of ["\n", "\r\n"]) {
      const code = [
        "docker run \\",
        "  --name web \\",
        "-p 80 \\",
        "  nginx:1.27 && \\",
        "  echo done",
        "ls",
      ].join(newline);
      expect(types(code, "bash")).toEqual(command);
      expect(rejoined(code, "bash")).toBe(code);
    }
  });

  test("doesn't color the file of a shell redirect as a command", () => {
    expect(
      types("sort < in.txt > out.txt 2>&1 && ls &> log & cat <(pwd)", "bash"),
    ).toEqual([
      "function:sort",
      "operator:<",
      "operator:>",
      "operator:>&1",
      "operator:&&",
      "function:ls",
      "operator:&>",
      "operator:&",
      "function:cat",
      "operator:<(",
      "function:pwd",
      "operator:)",
    ]);
  });

  test("colors a shell string and a here-document over several lines", () => {
    expect(
      types('git commit -m "one\n\ntwo \\" three"\ngit push', "bash"),
    ).toEqual([
      "function:git",
      "attribute-name:-m",
      'string:"one\n\ntwo \\" three"',
      "function:git",
    ]);
    expect(
      types("cat <<-'EOF' | sort\nline one\n\tEOF\n\tEOF2\nls", "bash"),
    ).toEqual([
      "function:cat",
      "operator:<<-",
      "string:'EOF'",
      "operator:|",
      "function:sort",
      "string:line one\n\tEOF\n",
      "function:EOF2",
      "function:ls",
    ]);
  });

  test("doesn't start a string over several lines at an apostrophe, or a here-document at a shift", () => {
    expect(types("echo don't\necho can't", "bash")).toEqual([
      "function:echo",
      "string:'t",
      "function:echo",
      "string:'t",
    ]);
    expect(types('echo "a\nls', "bash")).toEqual([
      "function:echo",
      'string:"a',
      "function:ls",
    ]);
    expect(types("echo $((x << y))\nls", "bash")).toContain("function:ls");
  });

  test("keeps every character of random slices of code in every language", () => {
    const samples: [string, string][] = [
      [
        "svelte",
        '<script lang="ts">\n  let { a = 1 }: P = $props();\n  $: b = `x ${a}`;\n</script>\n{#each items as { id }, i (id)}<B on:click|once={() => f(i)} {...rest}>&amp;{id}</B>{/each}\n<style lang="scss">\n  $g: 1rem; .a { &:hover { color: #{$c}; } }\n</style>',
      ],
      [
        "ts",
        'import { a } from "b";\nclass A extends B<T> { #x = "q\\"\\n"; @d m(p: string = `t${1}`): void { return /re[/]x/g.test(p) ? 1 : 2; } }\nconst f = (a, { b }) => a ?? b;',
      ],
      [
        "css",
        '@media (min-width: 1px) { a[href^="x"] > .b::before { content: "\\201C"; width: calc(1rem + 2px) !important; } }',
      ],
      ["json", '{ "a": [1, true, null, "x\\"y"], "b": { "c": -2.5e3 } }'],
      [
        "bash",
        "# c\nFOO=bar baz --flag \"x $y\" 'z' | grep -q $(cmd ${V}) > out && echo $ done; (sub)",
      ],
      [
        "bash",
        "a \\\n  -b 'c\nd' <<EOF <<-X\ne\nEOF\n\tf\n\tX\ng \"h\\\n\" \\",
      ],
      ["diff", "diff --git a/x b/x\n--- a/x\n+++ b/x\n@@ -1 +1 @@\n-a\n+b\n c"],
      [
        "java",
        'import a.B;\n@D("x") enum E { F(1) { int g() { return 0x1L; } }; /* h */\n  String s = """\n  i "j\\"\n  """; char c = \'\\n\'; }',
      ],
      [
        "go",
        "package a\nfunc (b *C[D]) e(f, g int) (h error) {\n\ti, j := `k\nl`, '\\''\n\tm(n{o: 1.5e3i}, \"\\x41\") // p\n}",
      ],
      [
        "sql",
        "WITH a AS (SELECT b::int, 'c''d', E'\\'' FROM \"e\" WHERE f = $1 AND g = ?) -- h\nCREATE FUNCTION i() AS $j$ SELECT 1 $j$; /* k */ `l`",
      ],
      [
        "promql",
        "sum by (a) (rate(b:c{d=~\"e|f\", g!='h'}[5m:1m] offset 1h30m)) / 1.5e3 # i",
      ],
      [
        "yaml",
        '%A 1\n---\na: &b !c {d: [e, \'f\'\'g\'], "h":1}\ni: |-  # j\n  k\n\n  l\n- m: "n\\"\n  o"\n  run: p --q ${{ r }}\n  expr: |\n    s > 1\n? t: {{ u }}',
      ],
    ];
    // Deterministic slices: unterminated strings, half tags, open braces.
    let seed = 1;
    const random = () => {
      seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
      return seed / 2_147_483_648;
    };
    for (const [lang, code] of samples) {
      for (let i = 0; i < 300; i++) {
        const start = Math.floor(random() * code.length);
        const slice = code.slice(start, start + Math.floor(random() * 80));
        const tokens = tokenize(slice, lang) ?? [];
        expect(rejoined(slice, lang), `${lang}: ${JSON.stringify(slice)}`).toBe(
          slice,
        );
        expect(
          tokens.every((t) => t.text.length > 0),
          lang,
        ).toBe(true);
      }
    }
  });
});

test("tokenizes a long list of names in linear time", () => {
  const code = `f(${"name, ".repeat(40_000)}name)`;
  const start = performance.now();
  tokenize(code, "js");
  // About 20 ms, and 4 s when each name reads the list again.
  expect(performance.now() - start).toBeLessThan(1000);
});

describe("tokenize: unterminated input", () => {
  test.each([
    ["js", '"abc', ['string:"abc']],
    ["js", "'abc\ndef", ["string:'abc"]],
    ["js", "/* abc", ["comment:/* abc"]],
    ["js", "`abc", ["string:`abc"]],
    ["js", "`a ${b", ["string:`a ", "special:${"]],
    ["css", "/* x", ["comment:/* x"]],
    [
      "json",
      '{"a": "b',
      ["brace:{", 'property-name:"a"', "punctuation::", 'string:"b'],
    ],
    ["sh", 'echo "abc', ["function:echo", 'string:"abc']],
    ["html", "<!-- x", ["comment:<!-- x"]],
    [
      "html",
      '<div class="a',
      [
        "angle-bracket:<",
        "tag-name:div",
        "attribute-name:class",
        "operator:=",
        'attribute-value:"a',
      ],
    ],
    ["svelte", "{#if a", ["brace:{", "control-keyword:#if"]],
    [
      "html",
      "<script>let a",
      [
        "angle-bracket:<",
        "tag-name:script",
        "angle-bracket:>",
        "definition-keyword:let",
        "definition:a",
      ],
    ],
  ])(
    "lexes unterminated %s %j to the end of the input",
    (lang, code, expected) => {
      expect(types(code, lang)).toEqual(expected);
      expect(rejoined(code, lang)).toBe(code);
    },
  );
});

describe("tokenize: Java", () => {
  test("marks what a class declares, and what a method does as local", () => {
    const tokens = types(
      `class Pay extends Base {
  private static final int MAX = 3;
  int a, b;
  Map<String, List<Integer>> byId = new HashMap<>();
  Pay(Clock clock) { this.clock = clock; }
  <T> List<T> find(String id, int... rest) throws IOException {
    var found = byId.get(id);
    for (Item item : items) use(item);
    return found;
  }
}`,
      "java",
    );
    const named = (type: string) =>
      tokens
        .filter((token) => token.startsWith(`${type}:`))
        .map((token) => token.slice(type.length + 1));
    expect(named("definition")).toEqual([
      "Pay",
      "MAX",
      "a",
      "b",
      "byId",
      "Pay",
      "find",
    ]);
    expect(named("local")).toEqual(["clock", "id", "rest", "found", "item"]);
    expect(named("function")).toEqual(["get", "use"]);
  });

  test("tells the body of an anonymous class and of a method apart", () => {
    const tokens = types(
      "class A { Runnable r = new Runnable() { public void run() { int n = 1; } }; void after() {} }",
      "java",
    );
    expect(tokens).toContain("definition:run");
    expect(tokens).toContain("local:n");
    expect(tokens).toContain("definition:after");
  });

  test("reads record, sealed, permits and yield as names too", () => {
    expect(
      types("sealed interface S permits R {} record R(int a) {}", "java"),
    ).toEqual(
      expect.arrayContaining([
        "keyword:sealed",
        "keyword:permits",
        "definition-keyword:record",
        "definition:R",
      ]),
    );
    const names = types("record.sealed(); int yield = permits;", "java");
    expect(names.filter((token) => token.includes("keyword"))).toEqual([
      "keyword:int",
    ]);
  });

  test("lexes text blocks, annotations, enum constants and lambdas", () => {
    expect(types('"""\n a "b" \\"""\n"""', "java").join("")).toBe(
      'string:"""\n a "b" escape:\\"string:""\n"""',
    );
    const tokens = types(
      "@A(b = 1) enum E { ONE, TWO(2); int n; } f((x, y) -> x, z -> E.ONE);",
      "java",
    );
    expect(tokens).toEqual(
      expect.arrayContaining([
        "annotation:@A",
        "definition:ONE",
        "definition:TWO",
        "definition:n",
        "local:x",
        "local:y",
        "local:z",
        "constant:ONE",
      ]),
    );
  });
});

describe("tokenize: Go", () => {
  test("marks functions, methods, parameters and results", () => {
    expect(
      types(
        "func (s *Server) Run(ctx context.Context, a, b int) (err error) {",
        "go",
      ),
    ).toEqual([
      "definition-keyword:func",
      "paren:(",
      "local:s",
      "operator:*",
      "type-name:Server",
      "paren:)",
      "definition:Run",
      "paren:(",
      "local:ctx",
      "punctuation:.",
      "property-name:Context",
      "punctuation:,",
      "local:a",
      "punctuation:,",
      "local:b",
      "type-name:int",
      "paren:)",
      "paren:(",
      "local:err",
      "type-name:error",
      "paren:)",
      "brace:{",
    ]);
  });

  test("marks every name before := as local", () => {
    const tokens = types(
      "func f() {\n\tvalue, err := g()\n\tfor i, v := range list {\n\t}\n}",
      "go",
    );
    expect(tokens.filter((token) => token.startsWith("local:"))).toEqual([
      "local:value",
      "local:err",
      "local:i",
      "local:v",
    ]);
  });

  test("marks grouped declarations, fields and keys", () => {
    const tokens = types(
      "const (\n\tA = iota\n\tB\n)\ntype T struct {\n\tName string\n}\nvar t, u = T{Name: `a\\n`}, nil",
      "go",
    );
    expect(tokens.filter((token) => token.startsWith("definition:"))).toEqual([
      "definition:A",
      "definition:B",
      "definition:T",
      "definition:t",
      "definition:u",
    ]);
    expect(
      tokens.filter((token) => token === "property-name:Name"),
    ).toHaveLength(2);
    // A raw string has no escapes.
    expect(tokens).toContain("string:`a\\n`");
    expect(tokens).toContain("constant:iota");
  });
});

describe("tokenize: SQL", () => {
  test("reads keywords in either case and names what is created", () => {
    expect(
      types(
        "create table if not exists app.users (id bigint primary key, name text)",
        "sql",
      ),
    ).toEqual([
      "keyword:create",
      "keyword:table",
      "keyword:if",
      "keyword:not",
      "keyword:exists",
      "definition:app",
      "punctuation:.",
      "definition:users",
      "paren:(",
      "keyword:bigint",
      "keyword:primary",
      "keyword:key",
      "punctuation:,",
      "keyword:text",
      "paren:)",
    ]);
  });

  test("reads words like date, key and first as names out of their context", () => {
    expect(
      types("select date, u.key, first from t where user = 1", "sql"),
    ).toEqual([
      "keyword:select",
      "punctuation:,",
      "punctuation:.",
      "property-name:key",
      "punctuation:,",
      "keyword:from",
      "keyword:where",
      "operator:=",
      "number:1",
    ]);
    expect(
      types("order by a desc nulls first, date '2026-01-01'", "sql"),
    ).toEqual(expect.arrayContaining(["keyword:first", "keyword:date"]));
  });

  test("marks the queries of WITH, aliases, parameters and casts", () => {
    const tokens = types(
      "WITH a AS (SELECT left(b, 2) AS c), d(e) AS (SELECT $1::int, :id) SELECT * FROM a LEFT JOIN d ON x ? 'y'",
      "sql",
    );
    expect(tokens).toEqual(
      expect.arrayContaining([
        "definition:a",
        "function:left",
        "local:c",
        "definition:d",
        "special:$1",
        "operator:::",
        "keyword:int",
        "special::id",
        "keyword:LEFT",
        "operator:?",
      ]),
    );
  });

  test("lexes the body of a function, and other dollar quotes as text", () => {
    expect(types("AS $fn$ SELECT 'a''b' $fn$", "sql")).toEqual([
      "keyword:AS",
      "string:$fn$",
      "keyword:SELECT",
      "string:'a''b'",
      "string:$fn$",
    ]);
    expect(types("= $$ select $$", "sql")).toEqual([
      "operator:=",
      "string:$$",
      "string: select ",
      "string:$$",
    ]);
  });
});

describe("tokenize: PromQL", () => {
  test("tells metrics, labels, functions and durations apart", () => {
    expect(
      types(
        'sum by (job) (rate(http:requests{code=~"5.."}[5m:1m] offset 1h30m)) > 0',
        "promql",
      ),
    ).toEqual([
      "function:sum",
      "keyword:by",
      "paren:(",
      "property-name:job",
      "paren:)",
      "paren:(",
      "function:rate",
      "paren:(",
      "variable-name:http:requests",
      "brace:{",
      "property-name:code",
      "operator:=~",
      'string:"5.."',
      "brace:}",
      "bracket:[",
      "number:5m",
      "punctuation::",
      "number:1m",
      "bracket:]",
      "keyword:offset",
      "number:1h30m",
      "paren:)",
      "paren:)",
      "operator:>",
      "number:0",
    ]);
  });
});

describe("tokenize: YAML", () => {
  test("tells keys and the kinds of values apart", () => {
    expect(
      types(
        "a: b c # d\nurl: http://x#y\n- on: 30s\n  e: true\n  f: ~\n  g: v1.2",
        "yaml",
      ),
    ).toEqual([
      "property-name:a",
      "punctuation::",
      "string:b c",
      "comment:# d",
      "property-name:url",
      "punctuation::",
      "string:http://x#y",
      "punctuation:-",
      "property-name:on",
      "punctuation::",
      "number:30s",
      "property-name:e",
      "punctuation::",
      "bool:true",
      "property-name:f",
      "punctuation::",
      "null:~",
      "property-name:g",
      "punctuation::",
      "string:v1.2",
    ]);
  });

  test("ends a block scalar at the indent of its key", () => {
    expect(types("- a: |\n    b: c\n\n    # d\n  e: f", "yml")).toEqual([
      "punctuation:-",
      "property-name:a",
      "punctuation::",
      "operator:|",
      "string:    b: c\n\n    # d\n",
      "property-name:e",
      "punctuation::",
      "string:f",
    ]);
  });

  test("lexes flow collections, anchors, tags and templates", () => {
    expect(
      types('a: &b {c: [1, d], "e":!f g}\nh: *b\ni: x-${{ j }}', "yaml"),
    ).toEqual([
      "property-name:a",
      "punctuation::",
      "special:&b",
      "brace:{",
      "property-name:c",
      "punctuation::",
      "bracket:[",
      "number:1",
      "punctuation:,",
      "string:d",
      "bracket:]",
      "punctuation:,",
      'property-name:"e"',
      "punctuation::",
      "special:!f",
      "string:g",
      "brace:}",
      "property-name:h",
      "punctuation::",
      "special:*b",
      "property-name:i",
      "punctuation::",
      "string:x-",
      "special:${{ j }}",
    ]);
  });

  test("reads a workflow's scripts as shell and a rule's expression as PromQL", () => {
    expect(
      types(
        "- run: |\n    npm ci --quiet\n  if: a\n- expr: up\n    == 0\n  for: 5m",
        "yaml",
      ),
    ).toEqual([
      "punctuation:-",
      "property-name:run",
      "punctuation::",
      "operator:|",
      "function:npm",
      "attribute-name:--quiet",
      "property-name:if",
      "punctuation::",
      "string:a",
      "punctuation:-",
      "property-name:expr",
      "punctuation::",
      "variable-name:up",
      "operator:==",
      "number:0",
      "property-name:for",
      "punctuation::",
      "number:5m",
    ]);
  });
});
